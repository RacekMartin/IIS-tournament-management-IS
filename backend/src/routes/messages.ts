import { Router } from "express";
import { db } from "../../prisma/db.js";

const router = Router();

// GET /api/v1/messages/userId
// Returns the authenticated user's inbox messages, newest first.
// TODO: once cookie auth is created, read the user id from the request instead.
router.get("/:id", async (req, res) => {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const messages = await db.inboxMessage.findMany({
    where: { receiverId: userId },
    orderBy: { createdAt: "desc" },
  });

  res.json(
    messages.map((m) => ({
      id: m.id,
      type: m.type,
      content: m.content,
      seen: m.seen,
      createdAt: m.createdAt,
    }))
  );
});

// PATCH /api/v1/messages/:id/seen
// Marks one of the user's messages as seen. Auth is not implemented yet, so
// the client passes its own id for now (TODO: read from the request).
router.patch("/:id/seen/:userId", async (req, res) => {
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  // Only update if this user actually owns the message and it is still unseen.
  const updated = await db.inboxMessage.updateMany({
    where: { id, receiverId: userId, seen: false },
    data: { seen: true },
  });

  if (updated.count === 0) {
    res.status(404).json({ error: "Message not found or already seen" });
    return;
  }

  // Return the new unread count so the client can update its badge immediately.
  const unreadCount = await db.inboxMessage.count({
    where: { receiverId: userId, seen: false },
  });

  res.json({ id, seen: true, unreadCount });
});

export default router;
