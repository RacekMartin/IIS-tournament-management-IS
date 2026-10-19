import type { Request, Response, NextFunction } from "express";
import z from "zod";
import { isAuthorizedUser } from "../repositories/tournament.repository.js";
import { tournamentIdParamsSchema } from "../validators/shared.validator.js";
import { AuthorizationError } from "../errors/errors.js";

export const tournamentAdminMiddleware = async (req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) => {
    let paramsValidationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        const errors = z.treeifyError(paramsValidationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }
    
    try {
        if (!req.userId ||
            !await isAuthorizedUser(paramsValidationResult.data.tournamentId, req.userId)) {
            throw new AuthorizationError();
        }
        next();
    } catch (error) {
        next(error);
    }
};