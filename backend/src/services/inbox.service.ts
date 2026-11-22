import { NotFoundError } from "../errors/errors.js";
import { MessageType } from "../generated/prisma/enums.js";
import * as InboxRepository from "../repositories/inbox.repository.js";
import * as TournamentRepository from "../repositories/tournament.repository.js";
import * as ParticipantRepository from "../repositories/participant.repository.js";

async function notifyAcceptedToTeam(receiverId: number, teamName: string) {
    return InboxRepository.createMessage(
        receiverId,
        MessageType.ACCEPTED_TO_TEAM,
        `You have been added to the ${teamName} team.`,
    );
}

async function notifyRemovedFromTeam(receiverId: number, teamName: string) {
    return InboxRepository.createMessage(
        receiverId,
        MessageType.REMOVED_FROM_TEAM,
        `You have been removed from the ${teamName} team.`,
    );
}

async function notifyPromotedToTeamLeader(receiverId: number, teamName: string) {
    return InboxRepository.createMessage(
        receiverId,
        MessageType.PROMOTED_TO_TEAM_LEADER,
        `You are now the leader of the ${teamName} team.`,
    );
}

async function notifyPromotedToAdmin(receiverId: number) {
    return InboxRepository.createMessage(
        receiverId,
        MessageType.PROMOTED_TO_ADMIN,
        "You have been promoted to an admin.",
    );
}

async function notifyTeamJoinRequest(
    receiverIds: number[],
    requesterName: string,
    teamName: string,
) {
    const content = `${requesterName} has requested to join the ${teamName} team.`;
    return InboxRepository.createMessages(
        [...new Set(receiverIds)].map((receiverId) => ({
            receiverId,
            type: MessageType.TEAM_JOIN_REQUEST,
            content,
        })),
    );
}

async function notifyTeamJoinRequestRejected(receiverId: number, teamName: string) {
    return InboxRepository.createMessage(
        receiverId,
        MessageType.TEAM_JOIN_REQUEST_REJECTED,
        `Your request to join the ${teamName} team was rejected.`,
    );
}

async function notifyTournamentPendingApproval(adminIds: number[], tournamentName: string) {
    if (adminIds.length === 0) {
        return;
    }
    return InboxRepository.createMessages(
        adminIds.map((receiverId) => ({
            receiverId: receiverId,
            type: MessageType.TOURNAMENT_PENDING_APPROVAL,
            content: `Tournament ${tournamentName} is waiting for your approval.`,
        })),
    );
}

async function notifyTournamentApproved(receiverId: number, tournamentName: string) {
    return InboxRepository.createMessage(
        receiverId,
        MessageType.TOURNAMENT_APPROVED,
        `Your tournament ${tournamentName} has been approved.`,
    );
}

async function notifyTournamentRejected(receiverId: number, tournamentName: string) {
    return InboxRepository.createMessage(
        receiverId,
        MessageType.TOURNAMENT_REJECTED,
        `Your tournament ${tournamentName} has been rejected.`,
    );
}

async function notifyTournamentScheduleChange(receiverId: number, tournamentName: string) {
    return InboxRepository.createMessage(
        receiverId,
        MessageType.MATCH_SCHEDULE_CHANGES,
        `Your tournament ${tournamentName} has new match schedule changes.`,
    );
}

async function notifyParticipantsAboutScheduleChange(tournamentId: number) {
    const tournamentType = await TournamentRepository.getTournamentType(tournamentId);
    const tournamentName = (await TournamentRepository.getTournamentName(tournamentId))?.name;

    if (!tournamentType || !tournamentName) {
        return;
    }

    const participants = await ParticipantRepository.getApprovedParticipantsInfo(tournamentId);

    for (const participant of participants) {
        const receiverId = tournamentType.isTeamTournament
            ? participant.team?.leaderId
            : participant.user?.id;

        if (receiverId) {
            await notifyTournamentScheduleChange(receiverId, tournamentName);
        }
    }
}

async function handleGetInbox(userId: number) {
    const messages = await InboxRepository.listByReceiver(userId);

    return messages.map((message) => ({
        id: message.id,
        type: message.type,
        content: message.content,
        seen: message.seen,
        createdAt: message.createdAt,
    }));
}

async function handleMarkSeen(messageId: number, userId: number) {
    // Only update if this user actually owns the message and it is still unseen.
    const updated = await InboxRepository.markSeen(messageId, userId);

    if (updated.count === 0) {
        throw new NotFoundError("message not found or already seen");
    }

    const unreadCount = await InboxRepository.countUnseen(userId);

    return { id: messageId, seen: true, unreadCount };
}

async function handleGetUnreadCount(userId: number) {
    return InboxRepository.countUnseen(userId);
}

async function handleGetLatestMessageId(userId: number) {
    return InboxRepository.getLatestMessageId(userId);
}

export {
    notifyAcceptedToTeam,
    notifyRemovedFromTeam,
    notifyPromotedToTeamLeader,
    notifyPromotedToAdmin,
    notifyTeamJoinRequest,
    notifyTeamJoinRequestRejected,
    notifyTournamentPendingApproval,
    notifyTournamentApproved,
    notifyTournamentRejected,
    notifyParticipantsAboutScheduleChange,
    handleGetInbox,
    handleMarkSeen,
    handleGetUnreadCount,
    handleGetLatestMessageId,
};
