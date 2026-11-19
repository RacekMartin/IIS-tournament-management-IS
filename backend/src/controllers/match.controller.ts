import type { Request, Response, NextFunction } from "express";
import { userIdParamsSchema } from "../validators/user.validator.js";
import * as MatchService from "../services/match.service.js";
import z from "zod";




async function listUsersUpcomingMatches(req: Request<{ userId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = userIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        const data = await MatchService.handleListUsersMatches(paramsValidationResult.data.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}


export { listUsersUpcomingMatches };