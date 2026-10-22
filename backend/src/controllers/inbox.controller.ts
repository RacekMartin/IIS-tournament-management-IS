import type { Response, Request, NextFunction } from "express";
import z from "zod";
import * as InboxService from "../services/inbox.service.js";
import { inboxParamsSchema, messageSeenParamsSchema } from "../validators/inbox.validator.js";

async function getInbox(req: Request<{ userId: string }>, res: Response, next: NextFunction) {
    const validationResult = inboxParamsSchema.safeParse(req.params);

    if (!validationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(validationResult.error).properties,
        });
    }

    // TODO(auth): read the user id from req.userId instead of the path/body once authentication is enabled.
    try {
        const data = await InboxService.handleGetInbox(validationResult.data.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function markSeen(req: Request<{ messageId: string; userId: string }>, res: Response, next: NextFunction) {
    const validationResult = messageSeenParamsSchema.safeParse(req.params);

    if (!validationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(validationResult.error).properties,
        });
    }

    // TODO(auth): read the user id from req.userId instead of the path/body once authentication is enabled.
    try {
        const data = await InboxService.handleMarkSeen(
            validationResult.data.messageId,
            validationResult.data.userId,
        );
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

export { getInbox, markSeen };
