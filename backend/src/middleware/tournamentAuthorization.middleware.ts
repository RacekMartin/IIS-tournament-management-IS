import type { Request, Response, NextFunction } from "express";
import z from "zod";
import { AuthenticationError, AuthorizationError } from "../errors/errors.js";
import { getTournamentAccess } from "../repositories/tournament.repository.js";
import { tournamentIdParamsSchema } from "../validators/shared.validator.js";

type TournamentPermission = "organizer" | "admin" | "creator";

/*
    NOTE: suggested by AI (apply factory design pattern to apply the DRY (Dont Repeat Yourself) principle)
    requireTournamentPermission is basically a factory which returnes an async function.

    Since the returned function is enclosed inside the function requireTournamentPermission(permission: TournamentPermission)
    it has access to permission parameter and can execute the logic its logic using the permission parameter.
*/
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

// here the factory is called 3 times - each time with a different permission value which effectively
// creates 3 instances of the function where each can be called for its specific usecase 
export const organizerOrHigherPermissionMiddleware = requireTournamentPermission("organizer");
export const creatorOrAdminPermissionMiddleware = requireTournamentPermission("creator");
export const adminOnlyPermissionMiddleware = requireTournamentPermission("admin");
