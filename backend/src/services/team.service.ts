import { del, put } from "@vercel/blob";
import { unlink, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/client";
import {
    ConflictError,
    NotFoundError,
    ServerError,
    ValidationError,
} from "../errors/errors.js";
import { RequestState, TournamentState  } from "../generated/prisma/enums.js";
import * as TeamRepository from "../repositories/team.repository.js";
import * as UserRepository from "../repositories/user.repository.js";
import * as TournamentRepository from "../repositories/tournament.repository.js";
import * as InboxService from "./inbox.service.js";
import { TEAM_LOGO_DIR, logoExtension } from "../uploads.js";
import type { TeamCreateInput, TeamJoinRequestDecision, TeamUpdateInput } from "../validators/team.validator.js";

const TEAM_LOGO_URL_PREFIX = "/uploads/teams/";

// Helper - one user can be a member of only one team in a tournament
async function assertUserIsFreeInTournament(userId: number, userName: string, tournamentId: number) {
    const otherTeam = await TeamRepository.getUserTeamInTournament(userId, tournamentId);
    if (otherTeam) {
        throw new ConflictError(`${userName} is already a member of another team in this tournament`);
    }
}

async function handleCreateTeam(creatorId: number, input: TeamCreateInput) {
    const tournament = await TournamentRepository.getTournamentJoinInfo(input.tournamentId);
    if (!tournament) {
        throw new NotFoundError("tournament not found");
    }

    if (tournament.permissionRequestState !== RequestState.APPROVED) {
        throw new ConflictError("tournament is not approved yet");
    }
    if (!tournament.isTeamTournament || tournament.teamSize === null) {
        throw new ConflictError("this is not a team tournament");
    }
    if (tournament.state !== TournamentState.CREATED) {
        throw new ConflictError("tournament is not accepting teams");
    }
    if (tournament._count.participants >= tournament.maxParticipants) {
        throw new ConflictError("maximum number of participants reached");
    }

    // Team creator is added automatically - he is removed from the list if he sent himself as well
    const memberIds = [...new Set(input.memberIds ?? [])].filter((id) => id !== creatorId);
    if (memberIds.length + 1 > tournament.teamSize) {
        throw new ValidationError(`a team can have at most ${tournament.teamSize} members`);
    }

    // Chcek if the memebers specified exist
    // Chcek if the members are not already part of another team
    for (const userId of [creatorId, ...memberIds]) {
        const user = await UserRepository.getById(userId);
        if (!user || user.isDeleted) {
            throw new NotFoundError(`user ${userId} not found`);
        }
        if (await TeamRepository.getUserTeamInTournament(userId, input.tournamentId)) {
            throw new ConflictError(`${user.firstName} ${user.lastName} is already in a team in this tournament`);
        }
    }

    // Store the newly created object so its data can be used for sending notiffication
    let team;
    try {
        team = await TeamRepository.createTeam({
            tournamentId: input.tournamentId,
            name: input.name,
            description: input.description ? input.description : null,
            membersLimit: tournament.teamSize,
            creatorId: creatorId,
            memberIds: memberIds,
            autoApproveOn: tournament.autoApproveOn,
        });
    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError && error.code === "P2002") {
            throw new ConflictError("team name is already taken in this tournament");
        }
        else{
            throw error;
        }
    }

    // One message for every member but the creator
    for (const userId of memberIds) {
        await InboxService.notifyAcceptedToTeam(userId, team.name);
    }

    return team;
}

async function handleRequestJoinTeam(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    const membership = await TeamRepository.getMembership(userId, teamId);
    let request;
    if (membership) {
        if (membership.joinRequestState === RequestState.UNHANDLED) {
            throw new ConflictError("team join request is already pending");
        }
        if (membership.joinRequestState === RequestState.APPROVED) {
            throw new ConflictError("already a member of this team");
        }
    }

    if (team._count.members >= team.membersLimit) {
        throw new ConflictError("team has reached its member limit");
    }

    const user = await UserRepository.getById(userId);
    if (!user || user.isDeleted) {
        throw new NotFoundError("user not found");
    }

    // Check if the user is already part of another team
    await assertUserIsFreeInTournament(userId, `${user.firstName} ${user.lastName}`, team.tournamentId);

    if (membership?.joinRequestState === RequestState.REJECTED) {
        const resubmitted = await TeamRepository.resubmitJoinRequest(userId, teamId);
        if (resubmitted.count === 0) {
            throw new ConflictError("team join request has changed; refresh and try again");
        }
        request = resubmitted;
    } else {
        request = await TeamRepository.createJoinRequest(userId, teamId);
    }
    const requesterName = `${user.firstName} ${user.lastName}`.trim();
    await InboxService.notifyTeamJoinRequest(
        [team.leaderId, team.creatorId],
        requesterName,
        team.name,
    );
    return request;
}

async function handleListJoinRequests(teamId: number) {
    if (!await TeamRepository.getTeamForMembership(teamId)) {
        throw new NotFoundError("team not found");
    }
    return TeamRepository.listPendingJoinRequests(teamId);
}

async function handleUpdateJoinRequestState(
    teamId: number,
    userId: number,
    joinRequestState: TeamJoinRequestDecision,
) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    if (joinRequestState === RequestState.APPROVED && team._count.members >= team.membersLimit) {
        throw new ConflictError("team is full");
    }

    // Pending request can exist until the member is accepted to another team
    if (joinRequestState === RequestState.APPROVED) {
        const user = await UserRepository.getById(userId);
        if (!user) {
            throw new NotFoundError("user not found");
        }
        // Check if the user is already part of another team
        await assertUserIsFreeInTournament(userId, `${user.firstName} ${user.lastName}`, team.tournamentId);
    }

    const updated = await TeamRepository.updateJoinRequestState(userId, teamId, joinRequestState);
    if (updated.count === 0) {
        throw new NotFoundError("pending team join request not found");
    }

    if (joinRequestState === RequestState.APPROVED) {
        await InboxService.notifyAcceptedToTeam(userId, team.name);
    } else {
        await InboxService.notifyTeamJoinRequestRejected(userId, team.name);
    }
    return { userId, teamId, joinRequestState };
}

async function handleGetMembershipState(teamId: number, userId: number) {
    if (!await TeamRepository.getTeamForMembership(teamId)) {
        throw new NotFoundError("team not found");
    }

    const membership = await TeamRepository.getMembership(userId, teamId);
    return { joinRequestState: membership?.joinRequestState ?? null };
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

// We are using Verel's Blob to store the uploaded images so the following helper functions are required

// Sotres logo to Blob disk storage and returns its value for DB
async function storeLogoFile(teamId: number, extension: string, file: Express.Multer.File): Promise<string> {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
        const blob = await put(`team-logos/${teamId}${extension}`, file.buffer, {
            access: "public",
            addRandomSuffix: true,
            contentType: file.mimetype,
        });
        return blob.url;
    }

    const filename = `${teamId}${extension}`;
    await writeFile(join(TEAM_LOGO_DIR, filename), file.buffer);
    return `${TEAM_LOGO_URL_PREFIX}${filename}`;
}

// Deleted the folder with logo images
async function removeLogoFile(logo: string) {
    if (logo.startsWith("http")) {
        await del(logo).catch(() => {});
        return;
    }
    if (logo.startsWith(TEAM_LOGO_URL_PREFIX)) {
        await unlink(join(TEAM_LOGO_DIR, basename(logo))).catch(() => {});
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

    let logo: string;
    try {
        logo = await storeLogoFile(teamId, extension, file);
    } catch {
        throw new ServerError("failed to store logo");
    }

    let updated;
    try {
        updated = await TeamRepository.updateLogo(teamId, logo);
    } catch {
        await removeLogoFile(logo);
        throw new ServerError("failed to update team");
    }

    // Delete the previous file after new logo is uploaded
    if (team.logo && team.logo !== logo) {
        await removeLogoFile(team.logo);
    }

    return updated;
}

async function handleDeleteTeam(teamId: number) {
    const team = await TeamRepository.getTeamLogoInfo(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    if (team.logo) {
        await removeLogoFile(team.logo);
    }

    // Hard delete would fail while the team is referenced by Match/Participant
    // rows (their foreign keys use onDelete: NoAction), so the row is kept.
    return TeamRepository.softDelete(teamId);
}

async function handleMakeLeader(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    const membership = await TeamRepository.getMembership(userId, teamId);
    if (membership?.joinRequestState !== RequestState.APPROVED) {
        throw new NotFoundError("membership not found");
    }

    const updated = await TeamRepository.updateLeader(teamId, userId);
    if (team.leaderId !== userId) {
        await InboxService.notifyPromotedToTeamLeader(userId, team.name);
    }
    return updated;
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

    // Check if the user is already part of another team
    await assertUserIsFreeInTournament(userId, `${user.firstName} ${user.lastName}`, team.tournamentId);

    if (await TeamRepository.getMembership(userId, teamId)) {
        throw new ConflictError("user is already a member of the team");
    }

    const membership = await TeamRepository.addMembership(teamId, userId);
    await InboxService.notifyAcceptedToTeam(userId, team.name);
    return membership;
}

async function handleRemoveMember(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    if (team.leaderId === userId) {
        throw new ConflictError("team leader cannot be removed");
    }

    const membership = await TeamRepository.getMembership(userId, teamId);

    // Also clears a pending/rejected join request, not just an approved
    // membership, so requesters are not stuck without an approve/reject route.
    const removed = await TeamRepository.removeMembership(userId, teamId);
    if (membership?.joinRequestState === RequestState.APPROVED) {
        await InboxService.notifyRemovedFromTeam(userId, team.name);
    }
    return removed;
}

export {
    handleCreateTeam,
    handleRequestJoinTeam,
    handleListJoinRequests,
    handleUpdateJoinRequestState,
    handleGetMembershipState,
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
