import { db } from "../../prisma/db.js";
import { RequestState } from "../generated/prisma/client.js";
import { NotFoundError } from "../errors/errors.js";

async function updateJoinRequestState(tournamentId: number, participantId: number, joinRequestState: RequestState) {
    const participant = await db.participant.updateMany({
        where: { tournamentId, participantId },
        data: { joinRequestState },
    });

    if (participant.count === 0) {
        throw new NotFoundError("participant not found");
    }

    return participant;
}

// used to get actual userIds, either of individual users or team leaderIds
async function getApprovedParticipantsInfoAll(tournamentId: number) {
    return await db.participant.findMany({
        where: {
            tournamentId,
            joinRequestState: "APPROVED"
        },
        select: {
            user: {
                select: {
                    id: true
                }
            },
            team: {
                select: {
                    leaderId: true
                }
            }
        }
    });
}

async function getApprovedParticipantsInfoSingle(tournamentId: number, participantId: number) {
    return await db.participant.findFirst({
        where: {
            tournamentId,
            participantId,
            joinRequestState: "APPROVED"
        },
        select: {
            user: {
                select: {
                    id: true
                }
            },
            team: {
                select: {
                    leaderId: true
                }
            }
        }
    });
}

async function getTournamentRequestStateTeam(tournamentId: number, teamId: number) {
    return await db.participant.findFirst({
        where: {
            tournamentId,
            teamId,
        },
        select: {
            joinRequestState: true
        }
    });
}

async function getTournamentRequestStateUser(tournamentId: number, userId: number) {
    return await db.participant.findFirst({
        where: {
            tournamentId,
            userId,
        },
        select: {
            joinRequestState: true
        }
    });
}

export {
    updateJoinRequestState,
    getApprovedParticipantsInfoAll,
    getApprovedParticipantsInfoSingle,
    getTournamentRequestStateTeam,
    getTournamentRequestStateUser
};