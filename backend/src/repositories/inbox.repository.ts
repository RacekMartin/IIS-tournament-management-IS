import { db } from "../../prisma/db.js";

async function listByReceiver(userId: number) {
    return db.inboxMessage.findMany({
        where: { receiverId: userId },
        orderBy: { createdAt: "desc" },
    });
}

async function markSeen(messageId: number, userId: number) {
    return db.inboxMessage.updateMany({
        where: { id: messageId, receiverId: userId, seen: false },
        data: { seen: true },
    });
}

async function countUnseen(userId: number) {
    return db.inboxMessage.count({
        where: { receiverId: userId, seen: false },
    });
}

// Message ids are monotonic, so the highest id doubles as a watermark for
// detecting new messages. Returns 0 when the user has no messages yet.
async function getLatestMessageId(userId: number) {
    const latest = await db.inboxMessage.findFirst({
        where: { receiverId: userId },
        orderBy: { id: "desc" },
        select: { id: true },
    });

    return latest?.id ?? 0;
}

export {
    listByReceiver,
    markSeen,
    countUnseen,
    getLatestMessageId,
};
