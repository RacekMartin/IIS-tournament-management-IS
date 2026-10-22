import type { Request, Response, NextFunction } from "express";
import z from "zod";
import { db } from "../../prisma/db.js";
import { AuthenticationError, AuthorizationError, NotFoundError } from "../errors/errors.js";
import { RequestState } from "../generated/prisma/client.js";
import { teamIdBodySchema } from "../validators/shared.validator.js";
import { teamIdParamsSchema } from "../validators/team.validator.js";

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

type TeamParamsPermission = "leader" | "leaderOrCreator" | "creator";

// For requests that have a teamId in the URL path, this middleware checks if the user has the required permission for that team.
function requireTeamParamsPermission(permission: TeamParamsPermission) {
    return async (req: Request<{ teamId: string }>, res: Response, next: NextFunction) => {
        const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
        if (!paramsValidationResult.success) {
            return res.status(400).json({
                errors: z.treeifyError(paramsValidationResult.error).properties,
            });
        }

        if (!req.userId) {
            return next(new AuthenticationError());
        }

        const teamId = paramsValidationResult.data.teamId;
        const userId = req.userId;

        try {
            if (permission === "leader") {
                const team = await db.team.findUnique({
                    where: { id: teamId },
                    select: { leaderId: true },
                });

                if (!team) {
                    throw new NotFoundError("team not found");
                }
                if (team.leaderId !== userId) {
                    throw new AuthorizationError();
                }

                return next();
            }

            const team = await db.team.findUnique({
                where: { id: teamId },
                select: { leaderId: true, creatorId: true },
            });

            if (!team) {
                throw new NotFoundError("team not found");
            }

            // The creator keeps control over a team they no longer lead.
            if (permission === "leaderOrCreator" && (team.leaderId === userId || team.creatorId === userId)) {
                return next();
            }

            if (permission === "creator") {
                const user = await db.user.findUnique({
                    where: { id: userId },
                    select: { isAdmin: true },
                });

                if (team.creatorId === userId || user?.isAdmin) {
                    return next();
                }
            }

            throw new AuthorizationError();
        } catch (error) {
            return next(error);
        }
    };
}

export const teamLeaderParamsPermissionMiddleware = requireTeamParamsPermission("leader");
export const teamLeaderOrCreatorParamsPermissionMiddleware = requireTeamParamsPermission("leaderOrCreator");
export const teamCreatorParamsPermissionMiddleware = requireTeamParamsPermission("creator");
