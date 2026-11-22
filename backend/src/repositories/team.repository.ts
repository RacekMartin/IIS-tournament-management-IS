import { db } from "../../prisma/db.js";
import { RequestState } from "../generated/prisma/client.js";
import { NotFoundError } from "../errors/errors.js";
import type { Prisma } from "../generated/prisma/client.js";
import type { TeamJoinRequestDecision } from "../validators/team.validator.js";

export interface TeamCreateData {
    tournamentId: number;
    name: string;
    description: string | null;
    membersLimit: number;
    creatorId: number; // leaderId = creatorId
    memberIds: number[];
    // from tournament table
    autoApproveOn: boolean;
}

type TeamUpdateData = {
    name: string;
    description: string | null;
};

// Every user payload returned by the team endpoints must leave out
// passwordHash, so the select is shared across all relations.
const userSelect = {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    isAdmin: true,
    isDeleted: true,
} satisfies Prisma.UserSelect;

async function createTeam(data: TeamCreateData) {
    // Everything inside is one transaction
    return db.$transaction(async (tx) => {
        // participantId value is assigned manually per tournament
        const latest = await tx.participant.aggregate({
            where: { tournamentId: data.tournamentId },
            _max: { participantId: true },
        });

        // creator is the first member, the members he picked follow
        const memberRows = [data.creatorId, ...data.memberIds].map((userId) => ({
            userId,
            joinRequestState: RequestState.APPROVED,
        }));

        // One nested create = one transaction, meaning either everything is saved or nothing
        return tx.team.create({
            data: {
                name: data.name,
                description: data.description,
                membersLimit: data.membersLimit,
                tournamentId: data.tournamentId,
                creatorId: data.creatorId,
                leaderId: data.creatorId,
                members: { create: memberRows },
                participations: {
                    create: {
                        tournamentId: data.tournamentId,
                        participantId: (latest._max.participantId ?? 0) + 1,
                        joinRequestState: data.autoApproveOn ? RequestState.APPROVED : RequestState.UNHANDLED,
                    },
                },
            },
        });
    });
}

async function getTeamForMembership(teamId: number) {
    return db.team.findUnique({
        where: { id: teamId, isDeleted: false },
        select: {
            id: true,
            name: true,
            isDeleted: true,
            leaderId: true,
            creatorId: true,
            tournamentId: true,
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

async function resubmitJoinRequest(userId: number, teamId: number) {
    return db.teamMember.updateMany({
        where: {
            userId,
            teamId,
            joinRequestState: RequestState.REJECTED,
        },
        data: { joinRequestState: RequestState.UNHANDLED },
    });
}

async function listPendingJoinRequests(teamId: number) {
    return db.teamMember.findMany({
        where: { teamId, joinRequestState: RequestState.UNHANDLED },
        orderBy: { userId: "asc" },
        include: {
            user: { select: userSelect },
        },
    });
}

async function updateJoinRequestState(
    userId: number,
    teamId: number,
    joinRequestState: TeamJoinRequestDecision,
) {
    return db.teamMember.updateMany({
        where: {
            userId,
            teamId,
            joinRequestState: RequestState.UNHANDLED,
        },
        data: { joinRequestState },
    });
}

async function removeMembership(userId: number, teamId: number) {
    const result = await db.teamMember.deleteMany({
        where: {
            userId,
            teamId,
        },
    });

    if (result.count === 0) {
        throw new NotFoundError("team membership not found");
    }

    return result;
}

async function listTeams() {
    return db.team.findMany({
        where: { isDeleted: false },
        include: {
            creator: { select: userSelect },
            leader: { select: userSelect },
            members: {
                where: { joinRequestState: RequestState.APPROVED },
                include: {
                    user: { select: userSelect },
                },
            },
        },
    });
}

async function getTeamById(id: number) {
    return db.team.findFirst({
        where: { id, isDeleted: false },
        include: {
            creator: { select: userSelect },
            leader: { select: userSelect },
            members: {
                where: { joinRequestState: RequestState.APPROVED },
                include: {
                    user: { select: userSelect },
                },
            },
            participations: {
                include: { tournament: true },
            },
        },
    });
}

async function getTeamLogoInfo(id: number) {
    return db.team.findFirst({
        where: { id, isDeleted: false },
        select: { id: true, logo: true },
    });
}

async function updateTeam(id: number, data: TeamUpdateData) {
    return db.team.update({
        where: { id },
        data,
    });
}

async function updateLogo(id: number, logo: string) {
    return db.team.update({
        where: { id },
        data: { logo },
    });
}

async function softDelete(id: number) {
    return db.team.update({
        where: { id },
        data: { isDeleted: true },
    });
}

async function updateLeader(teamId: number, userId: number) {
    return db.team.update({
        where: { id: teamId },
        data: { leaderId: userId },
    });
}

// A leader adding a member directly creates an approved membership, unlike a
// self-service join request which starts as UNHANDLED.
async function addMembership(teamId: number, userId: number) {
    return db.teamMember.create({
        data: {
            teamId,
            userId,
            joinRequestState: RequestState.APPROVED,
        },
    });
}

// Checks if the user is already an approved member of some team in this tournament
// Rejected and deleted teams does not count
async function getUserTeamInTournament(userId: number, tournamentId: number) {
    return db.teamMember.findFirst({
        where: {
            userId: userId,
            joinRequestState: RequestState.APPROVED,
            team: {
                tournamentId: tournamentId,
                isDeleted: false,
                participations: { some: { joinRequestState: { not: RequestState.REJECTED } } }
            },
        },
        select: { teamId: true },
    });
}

async function getTeamLeaderId(teamId: number) {
    return await db.team.findFirst({
        where: {
            id: teamId
        },
        select: {
            leaderId: true
        }
    });
}

export {
    createTeam,
    getTeamForMembership,
    getMembership,
    createJoinRequest,
    resubmitJoinRequest,
    listPendingJoinRequests,
    updateJoinRequestState,
    removeMembership,
    listTeams,
    getTeamById,
    getTeamLogoInfo,
    updateTeam,
    updateLogo,
    softDelete,
    updateLeader,
    addMembership,
    getUserTeamInTournament,
    getTeamLeaderId
};
