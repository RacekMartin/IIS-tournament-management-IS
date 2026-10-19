import type { Request, Response, NextFunction } from "express";
import z from "zod";
import { AuthenticationError, AuthorizationError } from "../errors/errors.js";
import { getTournamentAccess } from "../repositories/tournament.repository.js";
import { tournamentIdParamsSchema } from "../validators/shared.validator.js";

type TournamentPermission = "organizer" | "admin" | "creator";

function requireTournamentPermission(permission: TournamentPermission) {
    return async (req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) => {
        const paramsValidationResult = tournamentIdParamsSchema.safeParse(req.params);
        if (!paramsValidationResult.success) {
            return res.status(400).json({
                errors: z.treeifyError(paramsValidationResult.error).properties,
            });
        }

        if (!req.userId) {
            return next(new AuthenticationError());
        }

        try {
            const access = await getTournamentAccess(
                paramsValidationResult.data.tournamentId,
                req.userId,
            );
            let isAllowed = false;

            if (permission === "admin") {
                if (access.isAdmin) {
                    isAllowed = true;
                }
            } else if (permission === "creator") {
                if (access.isAdmin || access.isCreator) {
                    isAllowed = true;
                }
            } else if (permission === "organizer") {
                if (access.isAdmin || access.isCreator || access.isOrganizer) {
                    isAllowed = true;
                }
            }

            if (!isAllowed) {
                throw new AuthorizationError();
            }

            return next();
        } catch (error) {
            return next(error);
        }
    };
}

export const organizerOrHigherPermissionMiddleware = requireTournamentPermission("organizer");
export const creatorOrAdminPermissionMiddleware = requireTournamentPermission("creator");
export const adminOnlyPermissionMiddleware = requireTournamentPermission("admin");
