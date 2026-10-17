import type { Response, Request, NextFunction } from "express";
import z from "zod";
import { getTournamentSchema } from "../validators/tournament.validator.js";
import * as TournamentService from '../services/tournament.service.js';

async function getTournament(req: Request<{ tournamentId: number }>, res: Response, next: NextFunction) {
    const validationResult = await getTournamentSchema.safeParseAsync(req.params.tournamentId);

    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }

    try {
        const tournamentData = TournamentService.handleGetTournament(validationResult.data.tournamentId);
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


export { getTournament };