import type { Request, Response, NextFunction } from "express";
import z from "zod";
import * as UserService from "../services/user.service.js";
import { userUpdateBodySchema, userIdParamsSchema, userListQuerySchema  } from "../validators/user.validator.js";

async function listUsers(req: Request, res: Response, next: NextFunction) {
    const queryResult = userListQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
        const errors = z.treeifyError(queryResult.error).properties;
        return res.status(400).json({ errors });
    }

    try {
        const users = await UserService.handleListActiveUsers(queryResult.data.search);
        return res.status(200).send({ data: {users} });
    } catch (error) {
        return next(error);
    }
}

async function getUser(req: Request<{ userId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = userIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        const data = await UserService.handleGetUser(paramsValidationResult.data.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function getUserStats(req: Request<{ userId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = userIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        const data = await UserService.handleGetUserStats(paramsValidationResult.data.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function updateUser(req: Request<{ userId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = userIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = userUpdateBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await UserService.handleUpdateUser(
            paramsValidationResult.data.userId,
            bodyValidationResult.data,
        );
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function promoteUserToAdmin(req: Request<{ userId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = userIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        const data = await UserService.handlePromoteUserToAdmin(paramsValidationResult.data.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

async function deleteUser(req: Request<{ userId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = userIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        const data = await UserService.handleDeleteUser(paramsValidationResult.data.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

export {
    listUsers,
    getUser,
    getUserStats,
    updateUser,
    promoteUserToAdmin,
    deleteUser,
};
