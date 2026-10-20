import { db } from "../../prisma/db.js";
import { RequestState } from "../generated/prisma/client.js";
import { NotFoundError } from "../errors/errors.js";

async function getTeamForMembership(teamId: number) {
    return db.team.findUnique({
        where: { id: teamId, isDeleted: false },
        select: {
            id: true,
            isDeleted: true,
            leaderId: true,
            membersLimit: true,
            _count: {
                select: {
                    members: {
                        where: { joinRequestState: RequestState.APPROVED },
                    },
                },
            },
        },
    });
}

async function getMembership(userId: number, teamId: number) {
    return db.teamMember.findUnique({
        where: { userId_teamId: { userId, teamId } },
        select: { joinRequestState: true },
    });
}

async function createJoinRequest(userId: number, teamId: number) {
    return db.teamMember.create({
        data: {
            userId,
            teamId,
            joinRequestState: RequestState.UNHANDLED,
        },
    });
}

async function removeMembership(userId: number, teamId: number) {
    const result = await db.teamMember.deleteMany({
        where: {
            userId,
            teamId,
            joinRequestState: RequestState.APPROVED,
        },
    });

    if (result.count === 0) {
        throw new NotFoundError("team membership not found");
    }

    return result;
}

export {
    getTeamForMembership,
    getMembership,
    createJoinRequest,
    removeMembership,
};
