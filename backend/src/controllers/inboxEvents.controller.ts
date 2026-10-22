import type { Request, Response, NextFunction } from "express";
import * as InboxService from "../services/inbox.service.js";
import { eventsQuerySchema } from "../validators/inbox.validator.js";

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
    const validationResult = eventsQuerySchema.safeParse(req.query);
    return validationResult.success ? validationResult.data.userId : null;
}

function sendEvent(res: Response, event: string, data: unknown): void {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
}

// GET /api/v1/events
// Server-Sent Events stream. Notifies the client whenever it has new inbox
// messages so it can (re)fetch them over the regular REST API.
async function streamInbox(req: Request, res: Response, next: NextFunction) {
    const userId = currentUserId(req);
    if (userId === null) {
        return res.status(401).json({ error: "Unauthorized" });
    }

    // Resolve the initial state before the stream is opened so a database
    // failure can still be reported as a normal HTTP error.
    let lastCount: number;
    let lastMaxId: number;

    try {
        [lastCount, lastMaxId] = await Promise.all([
            InboxService.handleGetUnreadCount(userId),
            InboxService.handleGetLatestMessageId(userId),
        ]);
    } catch (error) {
        return next(error);
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    sendEvent(res, "sync", { unreadCount: lastCount });

    const poll = setInterval(async () => {
        try {
            const [count, maxId] = await Promise.all([
                InboxService.handleGetUnreadCount(userId),
                InboxService.handleGetLatestMessageId(userId),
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
        } catch (error) {
            console.error("SSE inbox poll failed", error);
        }
    }, POLL_INTERVAL_MS);

    const heartbeat = setInterval(() => {
        sendEvent(res, "ping", {});
    }, HEARTBEAT_MS);

    res.on("close", () => {
        clearInterval(poll);
        clearInterval(heartbeat);
    });
}

export { streamInbox };
