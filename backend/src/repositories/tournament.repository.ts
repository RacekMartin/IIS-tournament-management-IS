import { db } from "../../prisma/db.js";
import { ServerError } from "../errors/errors.js";

async function create() {

}

async function isTeamTournamet(tournamentId: number): Promise<undefined | boolean> {
    const tournament = await db.tournament.findFirst({
        where: {
            id: tournamentId
        }
    });

    return !tournament ? undefined : tournament.isTeamTournament;
}

// get all tournament info alongside the participant and match info
// to provide data for the tournament view
async function getById(tournamentId: number) {
    const queryStartedAt = performance.now();
    let tournament;

    try {
        tournament = await db.tournament.findFirst({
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
    } finally { // todo: deleted before submitting the project
        console.info(
            `[tournament] Database query for ${tournamentId} took ${Math.round(performance.now() - queryStartedAt)}ms`,
        );
    }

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
async function createUserParticipantionRequest(tournamentId: number, userId: number) {
    const latest = await db.participant.aggregate({ // gets the latest participant record 
        where: { tournamentId },
        _max: { participantId: true },
    });

    return db.participant.create({
        data: {
            tournamentId,
            participantId: (latest._max.participantId ?? 0) + 1, // manual autoincrement
            userId,
            canParticipate: false,
        },
    });
}

// the team is not yet permitted to join the tournament and they will be waiting for permission
// as there is no table for join requests, waiting for permission is done by setting the canParticipate flag
async function createTeamParticipantionRequest(tournamentId: number, teamId: number) {
    const latest = await db.participant.aggregate({ // gets the latest participant record 
        where: { tournamentId },
        _max: { participantId: true },
    });

    return db.participant.create({
        data: {
            tournamentId,
            participantId: (latest._max.participantId ?? 0) + 1, // manual autoincrement
            teamId,
            canParticipate: false,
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

export { create, getById, getTournamentJoinInfo, createUserParticipantionRequest, createTeamParticipantionRequest };