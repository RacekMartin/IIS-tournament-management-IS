import type { Request, Response, NextFunction } from "express";
import { userIdParamsSchema } from "../validators/user.validator.js";
import { matchParamsSchema, matchScoreBodySchema } from "../validators/match.validator.js";
import * as MatchService from "../services/match.service.js";
import z from "zod";




async function listUsersMatches(req: Request<{ userId: string }>, res: Response, next: NextFunction) {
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


async function updateMatchScore(req: Request<{ tournamentId: string; round: string; position: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = matchParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = matchScoreBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const match = await MatchService.handleUpdateMatchScore(
            paramsValidationResult.data.tournamentId,
            paramsValidationResult.data.round,
            paramsValidationResult.data.position,
            bodyValidationResult.data.side,
            bodyValidationResult.data.points,
        );
        return res.status(200).send({ data: { match } });
    } catch (error) {
        return next(error);
    }
}

export { listUsersMatches, updateMatchScore };