import type { Response, Request, NextFunction } from "express";
import z from "zod";
import { idSchema } from "../validators/shared.validator.js";
import * as TournamentService from '../services/tournament.service.js';
import { AuthenticationError } from "../errors/errors.js";

async function getTournament(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {
    const requestStartedAt = performance.now();
    res.once("finish", () => {
        console.info(
            `[tournament] GET /${req.params.tournamentId} responded with ${res.statusCode} in ${Math.round(performance.now() - requestStartedAt)}ms`,
        );
    });

    const validationResult = idSchema.safeParse(req.params);

    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }

    try {
        const tournamentData = await TournamentService.handleGetTournament(validationResult.data.tournamentId);
        return res.status(200)
            .send({
                data: {
                    tournament: tournamentData
                }
            })
    } catch (error) {
        next(error);
    }
}

async function requestJoinUser(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {

    let validationResult = idSchema.safeParse(req.params);
    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }

    const validTournamentId: number = validationResult.data.tournamentId;
    validationResult = idSchema.safeParse(req.body);
    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties
        return res.status(400).json({
            errors
        });
    }

    // this is only a form of defensive programming - this case should not happen if auth middleware was used properly
    if (!req.userId) {
        next(new AuthenticationError());
        return;
    }

    try {
        await TournamentService.handleRequestJoinUser(validTournamentId, req.userId);
        return res.status(201).send();
    } catch (error) {
        next(error);
    }  

}

export { getTournament, requestJoinUser, requestJoinTeam };