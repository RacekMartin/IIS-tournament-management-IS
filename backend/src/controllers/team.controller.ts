import type { Request, Response, NextFunction } from "express";
import z from "zod";
import { AuthenticationError } from "../errors/errors.js";
import * as TeamService from "../services/team.service.js";
import { teamIdBodySchema } from "../validators/shared.validator.js";

async function requestJoinTeam(req: Request, res: Response, next: NextFunction) {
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
        await TeamService.handleRequestJoinTeam(bodyValidationResult.data.teamId, req.userId);
        return res.status(201).send();
    } catch (error) {
        return next(error);
    }
}

async function leaveTeam(req: Request, res: Response, next: NextFunction) {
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
        const data = await TeamService.handleLeaveTeam(bodyValidationResult.data.teamId, req.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

export { requestJoinTeam, leaveTeam };
