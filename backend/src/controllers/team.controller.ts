import type { Request, Response, NextFunction } from "express";
import z from "zod";
import { AuthenticationError, ValidationError } from "../errors/errors.js";
import * as TeamService from "../services/team.service.js";
import {
    teamIdParamsSchema,
    teamMemberParamsSchema,
    teamUpdateBodySchema,
    teamMemberBodySchema,
    teamJoinRequestBodySchema,
    teamJoinRequestDecisionBodySchema,
    teamLeaveBodySchema,
    teamCreateBodySchema
} from "../validators/team.validator.js";

async function createTeam(req: Request, res: Response, next: NextFunction) {
    const bodyResult = teamCreateBodySchema.safeParse(req.body);
    if (!bodyResult.success) {
        const errors = z.treeifyError(bodyResult.error).properties;
        return res.status(400).json({ errors });
    }

    // This should not happen if auth middleware is used properly
    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const data = await TeamService.handleCreateTeam(req.userId, bodyResult.data);
        return res.status(201).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function listTeams(_req: Request, res: Response, next: NextFunction) {
    try {
        const data = await TeamService.handleListTeams();
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function requestJoinTeam(req: Request, res: Response, next: NextFunction) {
    const bodyValidationResult = teamJoinRequestBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    const userId = req.userId;
    if (!userId) {
        return next(new AuthenticationError());
    }

    try {
        await TeamService.handleRequestJoinTeam(bodyValidationResult.data.teamId, userId);
        return res.status(201).send({ data: null });
    } catch (error) {
        return next(error);
    }
}

async function leaveTeam(req: Request, res: Response, next: NextFunction) {
    const bodyValidationResult = teamLeaveBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    const userId = req.userId;
    if (!userId) {
        return next(new AuthenticationError());
    }

    try {
        await TeamService.handleLeaveTeam(bodyValidationResult.data.teamId, userId);
        return res.status(200).send({ data: null });
    } catch (error) {
        return next(error);
    }
}

async function getTeam(req: Request<{ teamId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        const data = await TeamService.handleGetTeam(paramsValidationResult.data.teamId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function getMyMembership(req: Request<{ teamId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const userId = req.userId;
    if (!userId) {
        return next(new AuthenticationError());
    }

    try {
        const data = await TeamService.handleGetMembershipState(
            paramsValidationResult.data.teamId,
            userId,
        );
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function listJoinRequests(req: Request<{ teamId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        const data = await TeamService.handleListJoinRequests(paramsValidationResult.data.teamId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function updateJoinRequestState(
    req: Request<{ teamId: string; userId: string }>,
    res: Response,
    next: NextFunction,
) {
    const paramsValidationResult = teamMemberParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = teamJoinRequestDecisionBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await TeamService.handleUpdateJoinRequestState(
            paramsValidationResult.data.teamId,
            paramsValidationResult.data.userId,
            bodyValidationResult.data.joinRequestState,
        );
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function updateTeam(req: Request<{ teamId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = teamUpdateBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await TeamService.handleUpdateTeam(
            paramsValidationResult.data.teamId,
            bodyValidationResult.data,
        );
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function uploadTeamLogo(req: Request<{ teamId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    if (!req.file) {
        return next(new ValidationError("no logo file uploaded"));
    }

    try {
        const data = await TeamService.handleUploadLogo(
            paramsValidationResult.data.teamId,
            req.file,
        );
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function deleteTeam(req: Request<{ teamId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        await TeamService.handleDeleteTeam(paramsValidationResult.data.teamId);
        return res.status(200).send({ data: null });
    } catch (error) {
        return next(error);
    }
}

async function makeLeader(req: Request<{ teamId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = teamMemberBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await TeamService.handleMakeLeader(
            paramsValidationResult.data.teamId,
            bodyValidationResult.data.userId,
        );
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function addMember(req: Request<{ teamId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = teamMemberBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await TeamService.handleAddMember(
            paramsValidationResult.data.teamId,
            bodyValidationResult.data.userId,
        );
        return res.status(201).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function removeMember(req: Request<{ teamId: string; userId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = teamMemberParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        await TeamService.handleRemoveMember(
            paramsValidationResult.data.teamId,
            paramsValidationResult.data.userId,
        );
        return res.status(200).send({ data: null });
    } catch (error) {
        return next(error);
    }
}

export {
    createTeam,
    listTeams,
    requestJoinTeam,
    leaveTeam,
    getTeam,
    getMyMembership,
    listJoinRequests,
    updateJoinRequestState,
    updateTeam,
    uploadTeamLogo,
    deleteTeam,
    makeLeader,
    addMember,
    removeMember,
};
