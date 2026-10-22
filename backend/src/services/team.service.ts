import { unlink, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import {
    ConflictError,
    NotFoundError,
    ServerError,
    ValidationError,
} from "../errors/errors.js";
import { RequestState } from "../generated/prisma/enums.js";
import * as TeamRepository from "../repositories/team.repository.js";
import * as UserRepository from "../repositories/user.repository.js";
import { TEAM_LOGO_DIR, logoExtension } from "../uploads.js";
import type { TeamUpdateInput } from "../validators/team.validator.js";

const TEAM_LOGO_URL_PREFIX = "/uploads/teams/";

async function handleRequestJoinTeam(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    const membership = await TeamRepository.getMembership(userId, teamId);
    if (membership) {
        if (membership.joinRequestState === RequestState.UNHANDLED) {
            throw new ConflictError("team join request is already pending");
        }
        if (membership.joinRequestState === RequestState.APPROVED) {
            throw new ConflictError("already a member of this team");
        }
        throw new ConflictError("previous team join request was rejected");
    }

    if (team._count.members >= team.membersLimit) {
        throw new ConflictError("team has reached its member limit");
    }

    return TeamRepository.createJoinRequest(userId, teamId);
}

async function handleLeaveTeam(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    if (team.leaderId === userId) {
        throw new ConflictError("team leader cannot leave without transferring leadership");
    }

    return TeamRepository.removeMembership(userId, teamId);
}

async function handleListTeams() {
    return TeamRepository.listTeams();
}

async function handleGetTeam(teamId: number) {
    const team = await TeamRepository.getTeamById(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    return team;
}

async function handleUpdateTeam(teamId: number, input: TeamUpdateInput) {
    if (!await TeamRepository.getTeamForMembership(teamId)) {
        throw new NotFoundError("team not found");
    }

    // The legacy endpoint stores null when the description is blank.
    const description = input.description ? input.description : null;

    try {
        return await TeamRepository.updateTeam(teamId, {
            name: input.name,
            description,
        });
    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
            throw new ConflictError("team name is already taken");
        }
        throw new ServerError("failed to update team");
    }
}

async function handleUploadLogo(teamId: number, file: Express.Multer.File) {
    const extension = logoExtension(file.mimetype);
    if (!extension) {
        throw new ValidationError("unsupported image type");
    }

    const team = await TeamRepository.getTeamLogoInfo(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    const filename = `${teamId}${extension}`;
    const logo = `${TEAM_LOGO_URL_PREFIX}${filename}`;
    const logoPath = join(TEAM_LOGO_DIR, filename);

    try {
        await writeFile(logoPath, file.buffer);
    } catch {
        throw new ServerError("failed to store logo");
    }

    let updated;
    try {
        updated = await TeamRepository.updateLogo(teamId, logo);
    } catch {
        // Roll back the freshly written file so no orphan is left behind.
        await unlink(logoPath).catch(() => {});
        throw new ServerError("failed to update team");
    }

    // Delete the previous file only after the database points at the new logo.
    if (team.logo && team.logo !== logo && team.logo.startsWith(TEAM_LOGO_URL_PREFIX)) {
        const previousLogoPath = join(TEAM_LOGO_DIR, basename(team.logo));
        await unlink(previousLogoPath).catch(() => {});
    }

    return updated;
}

async function handleDeleteTeam(teamId: number) {
    const team = await TeamRepository.getTeamLogoInfo(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    if (team.logo && team.logo.startsWith(TEAM_LOGO_URL_PREFIX)) {
        const logoPath = join(TEAM_LOGO_DIR, basename(team.logo));
        await unlink(logoPath).catch(() => {});
    }

    // Hard delete would fail while the team is referenced by Match/Participant
    // rows (their foreign keys use onDelete: NoAction), so the row is kept.
    return TeamRepository.softDelete(teamId);
}

async function handleMakeLeader(teamId: number, userId: number) {
    if (!await TeamRepository.getTeamForMembership(teamId)) {
        throw new NotFoundError("team not found");
    }

    const membership = await TeamRepository.getMembership(userId, teamId);
    if (membership?.joinRequestState !== RequestState.APPROVED) {
        throw new NotFoundError("membership not found");
    }

    return TeamRepository.updateLeader(teamId, userId);
}

async function handleAddMember(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    const user = await UserRepository.getById(userId);
    if (!user) {
        throw new NotFoundError("user not found");
    }
    if (user.isDeleted) {
        throw new ValidationError("user is deleted");
    }

    // `_count.members` only counts APPROVED memberships, matching the limit
    // check in handleRequestJoinTeam. Pending requests do not occupy a slot.
    if (team._count.members >= team.membersLimit) {
        throw new ConflictError("team is full");
    }

    if (await TeamRepository.getMembership(userId, teamId)) {
        throw new ConflictError("user is already a member of the team");
    }

    return TeamRepository.addMembership(teamId, userId);
}

async function handleRemoveMember(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    if (team.leaderId === userId) {
        throw new ConflictError("team leader cannot be removed");
    }

    // Also clears a pending/rejected join request, not just an approved
    // membership, so requesters are not stuck without an approve/reject route.
    return TeamRepository.removeMembership(userId, teamId);
}

export {
    handleRequestJoinTeam,
    handleLeaveTeam,
    handleListTeams,
    handleGetTeam,
    handleUpdateTeam,
    handleUploadLogo,
    handleDeleteTeam,
    handleMakeLeader,
    handleAddMember,
    handleRemoveMember,
};
