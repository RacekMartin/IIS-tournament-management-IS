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

const MINIMUM_TEAM_SIZE = 2;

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

    const participantReq = await TournamentRepository.createUserParticipantionRequest(tournamentId, userId, data.autoApproveOn);
    if (!participantReq) {
        throw new ServerError('unable to create participation request');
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

    const participantReq = await TournamentRepository.createTeamParticipantionRequest(tournamentId, teamId, data.autoApproveOn);

    if (!participantReq) {
        throw new ServerError('unable to create participation request');
    }
}

async function handleUpdateTournament(tournamentId: number, dataToUpdate: TournamentUpdateInput) {
    // if the user decides to change tournament type to team tournament team size needs to be provided as well
    // and has to be greater than MINIMUM_TEAM_SIZE
    if (dataToUpdate.isTeamTournament !== undefined && dataToUpdate.isTeamTournament === true) {
        if (!dataToUpdate.teamSize) {
            throw new ValidationError('team tournaments need to have team size specified');
        }
        if (dataToUpdate.teamSize < MINIMUM_TEAM_SIZE) {
            throw new ValidationError(`team size has to be atleast ${MINIMUM_TEAM_SIZE}`);
        }
    } else if (dataToUpdate.isTeamTournament !== undefined && dataToUpdate.isTeamTournament === false) {
        if (dataToUpdate.teamSize !== null) {
            throw new ValidationError('user tournaments cannot have a team size specified');
        }
    }

    return TournamentRepository.update(tournamentId, dataToUpdate);
}

async function handleUpdateTournamentApproval(tournamentId: number, permissionRequestState: RequestState) {
    return TournamentRepository.updateApproval(tournamentId, permissionRequestState);
}

async function handleUpdateTournamentOrganizer(tournamentId: number, organizerId: number | null) {
    return TournamentRepository.updateOrganizer(tournamentId, organizerId);
}

async function handleUpdateJoinRequestState(tournamentId: number, participantId: number, joinRequestState: RequestState) {
    if (!await TournamentRepository.getById(tournamentId)) {
        throw new NotFoundError('tournament not found');
    }

    try {
        return await ParticipantRepository.updateJoinRequestState(tournamentId, participantId, joinRequestState);
    } catch (error) {
        throw error;
    }
}

export {
    handleGetTournament,
    handleRequestJoinUser,
    handleRequestJoinTeam,
    handleUpdateTournament,
    handleUpdateTournamentApproval,
    handleUpdateTournamentOrganizer,
    handleUpdateJoinRequestState
};