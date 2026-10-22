import { NotFoundError } from "../errors/errors.js";
import * as InboxRepository from "../repositories/inbox.repository.js";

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
    handleGetInbox,
    handleMarkSeen,
    handleGetUnreadCount,
    handleGetLatestMessageId,
};
