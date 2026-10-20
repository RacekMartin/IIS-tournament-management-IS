import type { Request, Response, NextFunction } from "express";
import z from "zod";
import { db } from "../../prisma/db.js";
import { AuthenticationError, AuthorizationError, NotFoundError } from "../errors/errors.js";
import { RequestState } from "../generated/prisma/client.js";
import { teamIdBodySchema } from "../validators/shared.validator.js";

export const teamLeaderPermissionMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const bodyValidationResult = teamIdBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const team = await db.team.findUnique({
            where: { id: bodyValidationResult.data.teamId },
            select: { leaderId: true },
        });

        if (!team) {
            throw new NotFoundError("team not found");
        }

        if (team.leaderId !== req.userId) {
            throw new AuthorizationError();
        }

        return next();
    } catch (error) {
        return next(error);
    }
};

export const teamMemberPermissionMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const bodyValidationResult = teamIdBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const membership = await db.teamMember.findUnique({
            where: {
                userId_teamId: {
                    userId: req.userId,
                    teamId: bodyValidationResult.data.teamId,
                },
            },
            select: { joinRequestState: true },
        });

        if (membership?.joinRequestState !== RequestState.APPROVED) {
            throw new AuthorizationError();
        }

        return next();
    } catch (error) {
        return next(error);
    }
};
