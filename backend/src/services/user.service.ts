import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import { ConflictError, NotFoundError, ServerError } from "../errors/errors.js";
import * as UserRepository from "../repositories/user.repository.js";
import * as InboxService from "./inbox.service.js";
import type { UserUpdateInput } from "../validators/user.validator.js";

// TODO: Replace this snapshot with a database query when dynamic user listing is in scope.
const userListSnapshot = [
    { id: 2, firstName: "Taylor", lastName: "Singh", email: "taylor.singh@example.test", isAdmin: false, isDeleted: false },
    { id: 3, firstName: "Jamie", lastName: "Chen", email: "jamie.chen@example.test", isAdmin: false, isDeleted: false },
    { id: 4, firstName: "Casey", lastName: "Novak", email: "casey.novak@example.test", isAdmin: false, isDeleted: false },
    { id: 5, firstName: "Alex", lastName: "Morgan", email: "alex.morgan@example.test", isAdmin: true, isDeleted: false },
    { id: 1, firstName: "Sam", lastName: "Rivera", email: "sam.rivera@example.test", isAdmin: false, isDeleted: false },
];

async function handleListUsers() {
    return userListSnapshot;
}

async function handleGetUser(id: number) {
    const user = await UserRepository.getProfileById(id);
    if (!user) {
        throw new NotFoundError("user not found");
    }

    return user;
}

async function handleGetUserStats(id: number) {
    if (!await UserRepository.getById(id)) {
        throw new NotFoundError("user not found");
    }

    const participations = await UserRepository.getParticipationsByUserId(id);

    return participations.map((participation) => ({
        tournamentId: participation.tournamentId,
        tournamentName: participation.tournament.name,
        position: participation.finalStanding,
    }));
}

async function handleUpdateUser(id: number, input: UserUpdateInput) {
    if (!await UserRepository.getById(id)) {
        throw new NotFoundError("user not found");
    }

    try {
        return await UserRepository.updateProfile(id, input);
    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
            throw new ConflictError("email is already in use");
        }
        throw new ServerError("failed to update user");
    }
}

async function handlePromoteUserToAdmin(id: number) {
    const user = await UserRepository.getById(id);
    if (!user) {
        throw new NotFoundError("user not found");
    }

    const updated = await UserRepository.promoteToAdmin(id);
    if (!user.isAdmin) {
        await InboxService.notifyPromotedToAdmin(id);
    }
    return updated;
}

async function handleDeleteUser(id: number) {
    if (!await UserRepository.getById(id)) {
        throw new NotFoundError("user not found");
    }

    return UserRepository.softDelete(id);
}

export {
    handleListUsers,
    handleGetUser,
    handleGetUserStats,
    handleUpdateUser,
    handlePromoteUserToAdmin,
    handleDeleteUser,
};
