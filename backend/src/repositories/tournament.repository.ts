import { db } from "../../prisma/db.js";
import { NotFoundError, ServerError } from "../errors/errors.js";
import type { Prisma } from "../generated/prisma/client.js";
import type { TournamentUpdateInput } from "../validators/tournament.validator.js";


async function update(tournamentId: number, data: TournamentUpdateInput) {

    // this basically gets rid off possible undefined values that can be present inside the TournamentUpdateInput type
    // but cannot be present inside Prisma.TournamentUpdateInput type
    // if a value is undefined no attribute is added to updateData which stastisfies typescript checks for Prisma.TournamentUpdateInput
    const updateData = {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.startAt !== undefined && { startAt: data.startAt }),
        ...(data.isTeamTournament !== undefined && {
            isTeamTournament: data.isTeamTournament,
        }),
        ...(data.maxParticipants !== undefined && {
            maxParticipants: data.maxParticipants,
        }),
        ...(data.teamSize !== undefined && { teamSize: data.teamSize }),
        ...(data.autoApproveOn !== undefined && { autoApproveOn: data.autoApproveOn }),
    } satisfies Prisma.TournamentUpdateInput;

    const tournament = await db.tournament.update({
        where: {
            id: tournamentId
        },
        data: updateData
    });

    return tournament;
}

// get all tournament info alongside the participant and match info
// to provide data for the tournament view
async function getById(tournamentId: number) {
    let tournament = await db.tournament.findFirst({
        where: {
            id: tournamentId
        },
        include: {
            creator: true,
            matches: true,
            participants: {
                where: {
                    canParticipate: true
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true
                        }
                    },
                    team: {
                        select: {
                            id: true,
                            name: true,
                            logo: true,
                            leader: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true
                                }
                            },
                            _count: {
                                select: {
                                    members: true
                                }
                            }
                        }
                    }
                }
            },
        }
    });

    if (!tournament) {
        return undefined;
    }

    // some spread operator magic that basically deconstructs the tournament data
    // and then based on the tournament type includes/excludes different types of data
    // to the returned object
    const {
        isTeamTournament,
        teamSize,
        creator: tournamentCreator,
        matches,
        participants,
        ...tournamentData
    } = tournament;

    const common = {
        ...tournamentData,
        creator: {
            id: tournament.creatorId,
            firstName: tournamentCreator.firstName,
            lastName: tournamentCreator.lastName
        },
        matches
    };

    const participantInfo = participants.map((participant) => {
        if (isTeamTournament) {
            if (!participant.team) {
                throw new ServerError(
                    `Team tournament ${tournamentId} has a participant without a team`
                );
            }

            return {
                teamId: participant.team.id,
                name: participant.team.name,
                logo: participant.team.logo,
                currentMemberCount: participant.team._count.members,
                teamLeaderId: participant.team.leader.id,
                teamLeaderFullName: `${participant.team.leader.firstName} ${participant.team.leader.lastName}`
            };
        }

        if (!participant.user) {
            throw new ServerError(
                `Individual tournament ${tournamentId} has a participant without a user`
            );
        }

        return {
            id: participant.user.id,
            fullName: `${participant.user.firstName} ${participant.user.lastName}`
        };
    });

    return isTeamTournament
        ? { ...common, isTeamTournament: true, teamSize, participants: participantInfo }
        : { ...common, isTeamTournament: false, participants: participantInfo };
}

// the user is not yet permitted to join the tournament and they will be waiting for permission
// as there is no table for join requests, waiting for permission is done by setting the canParticipate flag
async function createUserParticipantionRequest(tournamentId: number, userId: number, autoApproveOn: boolean) {
    const latest = await db.participant.aggregate({ // gets the latest participant record 
        where: { tournamentId },
        _max: { participantId: true },
    });

    return db.participant.create({
        data: {
            tournamentId,
            participantId: (latest._max.participantId ?? 0) + 1, // manual autoincrement
            userId,
            canParticipate: autoApproveOn ? true : false
        },
    });
}

// the team is not yet permitted to join the tournament and they will be waiting for permission
// as there is no table for join requests, waiting for permission is done by setting the canParticipate flag
async function createTeamParticipantionRequest(tournamentId: number, teamId: number, autoApproveOn: boolean) {
    const latest = await db.participant.aggregate({ // gets the latest participant record 
        where: { tournamentId },
        _max: { participantId: true },
    });

    return db.participant.create({
        data: {
            tournamentId,
            participantId: (latest._max.participantId ?? 0) + 1, // manual autoincrement
            teamId,
            canParticipate: autoApproveOn ? true : false
        },
    });
}

// only returnes the number of participants whose canParticipate attribute is true
// those that were not permitted to join are not actual participants
async function getTournamentJoinInfo(tournamentId: number) {
    const tournament = await db.tournament.findFirst({
        where: {
            id: tournamentId
        },
        select: {
            maxParticipants: true,
            isTeamTournament: true,
            state: true,
            autoApproveOn: true,
            _count: {
                select: {
                    participants: {
                        where: { canParticipate: true }
                    }
                }
            }
        }
    });

    return tournament;
}

async function isAuthorizedUser(tournamentId: number, userId: number) {
    const authorizedUserIds = await db.tournament.findFirst({
        where: { id: tournamentId },
        select: {
            creatorId: true,
            organizerId: true
        }
    });

    if (!authorizedUserIds) {
        throw new NotFoundError('tournament not found');
    }

    if (authorizedUserIds.creatorId !== userId &&
        authorizedUserIds.organizerId !== userId
    ) {
        return false;
    }

    return true;
}

export { update, getById, getTournamentJoinInfo, createUserParticipantionRequest, createTeamParticipantionRequest, isAuthorizedUser };