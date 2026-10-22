import type { Request, Response, NextFunction } from "express";
import z from "zod";
import { db } from "../../prisma/db.js";
import { AuthenticationError, AuthorizationError } from "../errors/errors.js";
import { userIdParamsSchema } from "../validators/user.validator.js";

// Allows the user themselves or an admin to act on the user identified by :userId.
export const selfOrAdminPermissionMiddleware = async (
    req: Request<{ userId: string }>,
    res: Response,
    next: NextFunction,
) => {
    const paramsValidationResult = userIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const requestingUser = await db.user.findUnique({
            where: { id: req.userId },
            select: { isAdmin: true },
        });

        if (
            paramsValidationResult.data.userId === req.userId
            || requestingUser?.isAdmin === true
        ) {
            return next();
        }

        return next(new AuthorizationError());
    } catch (error) {
        return next(error);
    }
};

// Allows only authenticated users with the admin flag.
export const adminOnlyPermissionMiddleware = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const requestingUser = await db.user.findUnique({
            where: { id: req.userId },
            select: { isAdmin: true },
        });

        if (!requestingUser?.isAdmin) {
            return next(new AuthorizationError());
        }

        return next();
    } catch (error) {
        return next(error);
    }
};
