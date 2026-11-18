import type { Response, Request, NextFunction } from "express";
import z from "zod";
import * as InboxService from "../services/inbox.service.js";
import { AuthenticationError } from "../errors/errors.js";
import { messageSeenParamsSchema } from "../validators/inbox.validator.js";

async function getInbox(req: Request, res: Response, next: NextFunction) {
    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const data = await InboxService.handleGetInbox(req.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function markSeen(req: Request<{ messageId: string }>, res: Response, next: NextFunction) {
    const validationResult = messageSeenParamsSchema.safeParse(req.params);

    if (!validationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(validationResult.error).properties,
        });
    }

    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const data = await InboxService.handleMarkSeen(
            validationResult.data.messageId,
            req.userId,
        );
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

export { getInbox, markSeen };
