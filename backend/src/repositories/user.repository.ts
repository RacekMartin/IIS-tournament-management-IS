import { db } from "../../prisma/db.js";
import { RequestState } from "../generated/prisma/client.js";
import type { Prisma } from "../generated/prisma/client.js";
import type { UserListQuery, UserUpdateInput } from "../validators/user.validator.js";

export interface UserCreateData {
    firstName: string,
    lastName: string,
    email: string,
    passwordHash: string
};

const profileSelect = {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    isAdmin: true,
    isDeleted: true,
    memberships: {
        include: {
            team: true,
        },
    },
    createdTeams: true,
    ledTeams: true,
    createdTournaments: true,
} satisfies Prisma.UserSelect;

async function create(data: UserCreateData) {
    const user = await db.user.create({
        data,
        select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            isAdmin: true,
        },
    });
    return user;
}

async function listActiveUsers(filter: UserListQuery) {
    const where: Prisma.UserWhereInput = {
        isDeleted: false,
    };

    if (filter.search) {
        where.OR = [
            { firstName: { contains: filter.search, mode: "insensitive" } },
            { lastName: { contains: filter.search, mode: "insensitive" } },
        ];
    }

    if (filter.role === "ADMIN") {
        where.isAdmin = true;
    }
    if (filter.role === "USER") {
        where.isAdmin = false;
    }

    return db.user.findMany({
        where,
        select: { id: true, firstName: true, lastName: true, email: true, isAdmin: true },
        orderBy: { lastName: "asc" },
    });
}

async function listAdminIds() {
    const admins = await db.user.findMany({
        where: { isAdmin: true, isDeleted: false },
        select: { id: true },
    });
    return admins.map((admin) => admin.id);
}

async function getByEmail(email: string) {
    const user = await db.user.findFirst({
        where: { email },
    });
    return user;
}

async function getById(id: number) {
    const user = db.user.findFirst({
        where: { id },
    });
    return user;
}

async function getCurrentUserById(id: number) {
    return db.user.findUnique({
        where: { id },
        select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            isAdmin: true,
            isDeleted: true,
        },
    });
}

async function getProfileById(id: number) {
    return db.user.findUnique({
        where: { id },
        select: profileSelect,
    });
}

// Stats include both individual participations (Participant.userId = id) and
// team participations (Participant.teamId is set, the user is an approved
// member of that team via TeamMember), so a user also sees tournaments he
// played as part of a team. Only APPROVED team memberships count: pending
// (UNHANDLED) or rejected join requests are not yet part of the team.
// Only APPROVED participations count: pending (UNHANDLED) or rejected
// participations mean the user has not been approved for the tournament
// yet and must not appear in the profile stats. Only APPROVED tournaments
// (admin-approved via permissionRequestState) count as well.
async function getParticipationsByUserId(id: number) {
    return db.participant.findMany({
        where: {
            joinRequestState: RequestState.APPROVED,
            tournament: {
                permissionRequestState: RequestState.APPROVED,
            },
            OR: [
                { userId: id },
                {
                    team: {
                        members: {
                            some: { userId: id, joinRequestState: RequestState.APPROVED },
                        },
                    },
                },
            ],
        },
        include: {
            tournament: {
                select: {
                    id: true,
                    name: true,
                },
            },
        },
    });
}

async function updateProfile(id: number, data: UserUpdateInput) {
    return db.user.update({
        where: { id },
        data: {
            firstName: data.firstName,
            lastName: data.lastName,
            email: data.email,
        },
        select: profileSelect,
    });
}

async function promoteToAdmin(id: number) {
    return db.user.update({
        where: { id },
        data: { isAdmin: true },
        select: profileSelect,
    });
}

async function softDelete(id: number) {
    return db.user.update({
        where: { id },
        data: { isDeleted: true },
        select: profileSelect,
    });
}

export {
    getByEmail,
    getById,
    listActiveUsers,
    listAdminIds,
    getCurrentUserById,
    create,
    getProfileById,
    getParticipationsByUserId,
    updateProfile,
    promoteToAdmin,
    softDelete,
}
