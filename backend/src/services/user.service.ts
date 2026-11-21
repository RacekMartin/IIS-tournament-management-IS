import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import { ConflictError, NotFoundError, ServerError } from "../errors/errors.js";
import * as UserRepository from "../repositories/user.repository.js";
import * as InboxService from "./inbox.service.js";
import type { UserListQuery ,UserUpdateInput } from "../validators/user.validator.js";

async function handleListActiveUsers(query: UserListQuery) {
    return UserRepository.listActiveUsers(query);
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
    handleListActiveUsers,
    handleGetUser,
    handleGetUserStats,
    handleUpdateUser,
    handlePromoteUserToAdmin,
    handleDeleteUser,
};
