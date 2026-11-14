import type { Request, Response, NextFunction } from "express";
import * as InboxService from "../services/inbox.service.js";
import { AuthenticationError } from "../errors/errors.js";

const POLL_INTERVAL_MS = 5_000;
const HEARTBEAT_MS = 15_000;

function sendEvent(res: Response, event: string, data: unknown): void {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
}

// GET /api/v1/events
// Server-Sent Events stream. Notifies the client whenever it has new inbox
// messages so it can (re)fetch them over the regular REST API.
async function streamInbox(req: Request, res: Response, next: NextFunction) {
    const userId = req.userId;
    if (!userId) {
        return next(new AuthenticationError());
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
                sendEvent(res, "new-message", { unreadCount: count });
            } else if (count !== lastCount) {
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
