import { ConflictError, NotFoundError, ServerError, ValidationError } from '../errors/errors.js';
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";

import { RequestState, TournamentState } from '../generated/prisma/enums.js';
import type {
    TournamentCreateInput,
    TournamentListQuery,
    TournamentUpdateInput,
} from '../validators/tournament.validator.js';

import * as TournamentRepository from '../repositories/tournament.repository.js';
import * as ParticipantRepository from '../repositories/participant.repository.js';
import * as UserRepository from '../repositories/user.repository.js';
import * as InboxService from './inbox.service.js';
import * as TeamRepository from '../repositories/team.repository.js';

const MINIMUM_TEAM_SIZE = 2;

async function handleListApprovedTournaments(query: TournamentListQuery) {
    return TournamentRepository.list({
        permissionRequestState: RequestState.APPROVED,
        search: query.search,
        state: query.state,
    });
}

async function handleListPendingTournaments() {
    return TournamentRepository.list({
        permissionRequestState: RequestState.UNHANDLED,
    });
}

async function handleCreateTournament(creatorId: number, input: TournamentCreateInput) {
    // Chcek if the tournament is team or single player and assert
    // whether the team size is valid 
    if (input.isTeamTournament) {
        if (input.teamSize === null || input.teamSize === undefined) {
            throw new ValidationError('team tournaments need to have team size specified');
        }
        if (input.teamSize < MINIMUM_TEAM_SIZE) {
            throw new ValidationError(`team size has to be at least ${MINIMUM_TEAM_SIZE}`);
        }
    }
    else {
        if (input.teamSize !== null && input.teamSize !== undefined) {
            throw new ValidationError('individual tournaments cannot have a team size specified');
        }
    }

    if (input.startAt.getTime() <= Date.now()) {
        throw new ValidationError('tournament has to start in the future');
    }

    // Store the newly created object so its data can be used for sending notiffication
    let created;
    try {
        created = await TournamentRepository.create({
            name: input.name,
            description: input.description ? input.description : null,
            startAt: input.startAt,
            isTeamTournament: input.isTeamTournament,
            maxParticipants: input.maxParticipants,
            teamSize: input.teamSize ?? null,
            autoApproveOn: input.autoApproveOn ?? false,
            creatorId: creatorId,
        });
    } catch (error) {
        // Chceck if the error being proppageted is caused by inputting already
        // existing tournament name
        if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
            throw new ConflictError('tournament name has alredy been used in the past');
        }
        else {
            throw error;
        }
    }

    const adminIds = await UserRepository.listAdminIds();
    await InboxService.notifyTournamentPendingApproval(adminIds, created.name);

    return created;
}

async function handleGetTournament(tournamentId: number) {
    try {
        const tournament = await TournamentRepository.getById(tournamentId);

        if (!tournament) {
            throw new NotFoundError(`tournament with ${tournamentId} id not found`);
        }

        return tournament;
    } catch (error) {
        throw error; // propagate errors thrown in repository layer
    }
}

async function handleListUnapprovedParticipants(tournamentId: number) {
    const participants = await TournamentRepository.listUnapprovedParticipants(tournamentId);
    if (!participants) {
        throw new NotFoundError("tournament not found");
    }
    return participants;
}

async function handleRequestJoinUser(tournamentId: number, userId: number) {

    const data = await TournamentRepository.getTournamentJoinInfo(tournamentId);
    if (!data) {
        throw new NotFoundError('tournament not found');
    }

    if (data.isTeamTournament) {
        throw new ConflictError('cannot join a team tournament as a single user');
    }
    if (data.state !== TournamentState.CREATED) {
        throw new ConflictError('tournament is not accepting join requests');
    }
    if (data._count.participants >= data.maxParticipants) {
        throw new ConflictError('maximum number of participants reached');
    }

    try {
        const participantReq = await TournamentRepository.createUserParticipantionRequest(tournamentId, userId, data.autoApproveOn);
        if (!participantReq) {
            throw new ServerError('unable to create participation request');
        }

        if (data.autoApproveOn) {   // with autoapprove on only the user who made the request will be messaged
            const tournamentName = (await TournamentRepository.getTournamentName(tournamentId))?.name;
            if (tournamentName) {
                await InboxService.notifyAcceptedToTournament(userId, tournamentName);
            }
        } else {    // with autoapprove off only the tournament organizer and creator get messaged 
            const tournamentName = (await TournamentRepository.getTournamentName(tournamentId))?.name;
            const ids = await TournamentRepository.getTournamentOrganizerAndCreator(tournamentId);

            if (!ids || !tournamentName) return;

            await InboxService.notifyPendingTournamentJoinRequest(tournamentName, ids.creatorId);
            if (ids.organizerId) await InboxService.notifyPendingTournamentJoinRequest(tournamentName, ids.organizerId);
        }

        return participantReq;
    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            const joinRequestState = (await ParticipantRepository.getTournamentRequestStateUser(tournamentId, userId))?.joinRequestState;
            if (!joinRequestState)
                throw new ServerError('unable to determine participation request state');

            if (joinRequestState === "APPROVED")
                throw new ConflictError("already participating in the tournament");
            else if (joinRequestState === "REJECTED")
                throw new ConflictError('your request has already been rejected');
            else if (joinRequestState === "UNHANDLED")
                throw new ConflictError('your request is being handled');
        }

        throw error;
    }
}

async function handleRequestJoinTeam(tournamentId: number, teamId: number) {

    const data = await TournamentRepository.getTournamentJoinInfo(tournamentId);
    if (!data) {
        throw new NotFoundError('tournament not found');
    }

    if (!data.isTeamTournament) {
        throw new ConflictError('cannot join a user tournament as a team');
    }
    if (data.state !== TournamentState.CREATED) {
        throw new ConflictError('tournament is not accepting join requests');
    }
    if (data._count.participants >= data.maxParticipants) {
        throw new ConflictError('maximum number of participants reached');
    }

    try {
        const participantReq = await TournamentRepository.createTeamParticipantionRequest(tournamentId, teamId, data.autoApproveOn);
        if (!participantReq) {
            throw new ServerError('unable to create participation request');
        }
        if (data.autoApproveOn) {   // with autoapprove on only the user who made the request will be messaged
            const tournamentName = (await TournamentRepository.getTournamentName(tournamentId))?.name;
            const teamLeaderId = (await TeamRepository.getTeamLeaderId(teamId))?.leaderId;

            if (tournamentName && teamLeaderId) {
                await InboxService.notifyAcceptedToTournament(teamLeaderId, tournamentName);
            }

        } else {    // with autoapprove off only the tournament organizer and creator get messaged 
            const tournamentName = (await TournamentRepository.getTournamentName(tournamentId))?.name;
            const ids = await TournamentRepository.getTournamentOrganizerAndCreator(tournamentId);

            if (!ids || !tournamentName) return;

            await InboxService.notifyPendingTournamentJoinRequest(tournamentName, ids.creatorId);
            if (ids.organizerId) await InboxService.notifyPendingTournamentJoinRequest(tournamentName, ids.organizerId);
        }

    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            const joinRequestState = (await ParticipantRepository.getTournamentRequestStateTeam(tournamentId, teamId))?.joinRequestState;
            if (!joinRequestState)
                throw new ServerError('unable to determine participation request state');

            if (joinRequestState === "APPROVED")
                throw new ConflictError("already participating in the tournament");
            else if (joinRequestState === "REJECTED")
                throw new ConflictError('your request has already been rejected');
            else if (joinRequestState === "UNHANDLED")
                throw new ConflictError('your request is being handled');
        }

        throw error;
    }
}

async function handleGenerateTournamentBracket(tournamentId: number) {
    const updatedBracket = await TournamentRepository.generateBracket(tournamentId);

    // the score is already saved at this point, a failed notification
    // should not turn the whole request into an error
    try {
        await InboxService.notifyParticipantsScheduleChange(tournamentId);
    } catch (error) {
        console.error(`failed to send schedule change notifications for tournament ${tournamentId}`, error);
    }

    return updatedBracket;
}

async function handleUpdateTournament(tournamentId: number, dataToUpdate: TournamentUpdateInput) {
    if (dataToUpdate.teamSize !== undefined) {
        const tournament = await TournamentRepository.getTournamentJoinInfo(tournamentId);
        if (!tournament) {
            throw new NotFoundError('tournament not found');
        }

        if (tournament.isTeamTournament) {
            if (dataToUpdate.teamSize === null) {
                throw new ValidationError('team tournaments need to have team size specified');
            }
            if (dataToUpdate.teamSize < MINIMUM_TEAM_SIZE) {
                throw new ValidationError(`team size has to be atleast ${MINIMUM_TEAM_SIZE}`);
            }
        } else if (dataToUpdate.teamSize !== null) {
            throw new ValidationError('user tournaments cannot have a team size specified');
        }
    }

    const updatedTournament = await TournamentRepository.update(tournamentId, dataToUpdate);

    // if the tournament state was updated, inbox messages need to be sent
    if (dataToUpdate.state !== undefined) {
        if (dataToUpdate.state === "CANCELLED")
            await InboxService.notifyParticipantsTournamentCancelled(tournamentId);
        else if (dataToUpdate.state === "IN_PROGRESS")
            await InboxService.notifyParticipantsTournamentStarted(tournamentId);
        else if (dataToUpdate.state === "ENDED")
            await InboxService.notifyParticipantsTournamentEnded(tournamentId);
    }

    return updatedTournament;
}

async function handleUpdateTournamentApproval(tournamentId: number, permissionRequestState: RequestState) {
    // Load tournaments data before the update
    const tournament = await TournamentRepository.getSummaryById(tournamentId);
    if (!tournament) {
        throw new NotFoundError('tournament not found');
    }

    // Tournament that has already started can not be approved, it can only be rejected
    if (permissionRequestState === RequestState.APPROVED && tournament.startAt.getTime() <= Date.now()) {
        throw new ConflictError('tournament start date has already passed');
    }

    const updated = await TournamentRepository.updateApproval(tournamentId, permissionRequestState);

    // Prevent sending multiple notiffications when admin accidentaly clicks twice
    if (tournament.permissionRequestState !== permissionRequestState) {
        if (permissionRequestState === RequestState.APPROVED) {
            await InboxService.notifyTournamentApproved(tournament.creatorId, tournament.name);
        } else {
            await InboxService.notifyTournamentRejected(tournament.creatorId, tournament.name);
        }
    }

    return updated;
}

async function handleUpdateTournamentOrganizer(tournamentId: number, organizerId: number | null) {
    const tournament = await TournamentRepository.getTournamentOrganizerId(tournamentId);
    if (!tournament) throw new NotFoundError("tournament not found");

    if (tournament.organizerId !== null && organizerId !== null) {
        throw new ConflictError("organizer already assigned");
    }

    return TournamentRepository.updateOrganizer(tournamentId, organizerId);
}

async function handleUpdateJoinRequestState(tournamentId: number, participantId: number, joinRequestState: RequestState) {

    const isTeamTournament = (await TournamentRepository.getTournamentType(tournamentId))?.isTeamTournament;
    const tournamentName = (await TournamentRepository.getTournamentName(tournamentId))?.name;

    if (isTeamTournament === undefined || tournamentName === undefined) {
        throw new NotFoundError('tournament not found');
    }

    try {
        const data = await ParticipantRepository.updateJoinRequestState(tournamentId, participantId, joinRequestState);
        const participantInfo = (await ParticipantRepository.getApprovedParticipantsInfoSingle(tournamentId, participantId));

        if (joinRequestState === "APPROVED") {
            if (participantInfo?.team?.leaderId) {
                await InboxService.notifyAcceptedToTournament(participantInfo.team.leaderId, tournamentName);
            } else if (participantInfo?.user?.id) {
                await InboxService.notifyAcceptedToTournament(participantInfo.user.id, tournamentName);
            }
        } else if (joinRequestState === "REJECTED") {
            if (participantInfo?.team?.leaderId) {
                await InboxService.notifyRejectedFromTournament(participantInfo.team.leaderId, tournamentName);
            } else if (participantInfo?.user?.id) {
                await InboxService.notifyRejectedFromTournament(participantInfo.user.id, tournamentName);
            }
        }

        return data;
    } catch (error) {
        throw error;
    }
}

export {
    handleCreateTournament,
    handleListApprovedTournaments,
    handleListPendingTournaments,
    handleGetTournament,
    handleListUnapprovedParticipants,
    handleRequestJoinUser,
    handleRequestJoinTeam,
    handleGenerateTournamentBracket,
    handleUpdateTournament,
    handleUpdateTournamentApproval,
    handleUpdateTournamentOrganizer,
    handleUpdateJoinRequestState
};