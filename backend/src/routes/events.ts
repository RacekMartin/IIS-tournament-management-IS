import { Router, type Request, type Response } from "express";
import { db } from "../../prisma/db.js";

const router = Router();

// How often to check the inbox for new messages while a client is connected
const POLL_INTERVAL_MS = 5_000;
// Keep the connection alive so proxies/load balancers don't drop it silently
const HEARTBEAT_MS = 15_000;


// Resolves the id of the currently authenticated user.
// TODO: Auth is not implemented yet. For now the client passes its own id as a
// query parameter. Once cookie-based auth lands, replace this with reading the
// user from the request (e.g. `req.user.id` populated by an auth middleware)
// and drop the `userId` query parameter entirely.
function currentUserId(req: Request): number | null {
  const id = Number(req.query.userId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function unseenCount(userId: number): Promise<number> {
  return db.inboxMessage.count({
    where: { receiverId: userId, seen: false },
  });
}

// Highest message id for this user. Ids are monotonic, so this doubles as a
// watermark that reliably detects new messages even if the unseen count
// returns to a previous value (e.g. mark-seen + new message in one window).
async function latestMessageId(userId: number): Promise<number> {
  const latest = await db.inboxMessage.findFirst({
    where: { receiverId: userId },
    orderBy: { id: "desc" },
    select: { id: true },
  });
  return latest?.id ?? 0;
}

function sendEvent(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

// GET /api/v1/events
// Server-Sent Events stream. Notifies the client whenever it has new inbox
// messages so it can (re)fetch them over the regular REST API.
router.get("/", async (req, res) => {
  const userId = currentUserId(req);
  if (userId === null) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  let lastCount = await unseenCount(userId);
  let lastMaxId = await latestMessageId(userId);
  sendEvent(res, "sync", { unreadCount: lastCount });

  const poll = setInterval(async () => {
    try {
      const [count, maxId] = await Promise.all([
        unseenCount(userId),
        latestMessageId(userId),
      ]);

      if (maxId > lastMaxId) {
        // A new message arrived: tell the client to refetch (badge also updates).
        sendEvent(res, "new-message", { unreadCount: count });
      } else if (count !== lastCount) {
        // Count changed without a new message (e.g. marked seen in another
        // tab); just push the corrected count.
        sendEvent(res, "sync", { unreadCount: count });
      }

      lastMaxId = maxId;
      lastCount = count;
    } catch (err) {
      console.error("SSE inbox poll failed", err);
    }
  }, POLL_INTERVAL_MS);

  const heartbeat = setInterval(() => {
    sendEvent(res, "ping", {});
  }, HEARTBEAT_MS);

  res.on("close", () => {
    clearInterval(poll);
    clearInterval(heartbeat);
  });
});

export default router;
