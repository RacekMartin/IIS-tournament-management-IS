import type { Response, Request, NextFunction } from "express";
import z from "zod";
import * as TournamentService from '../services/tournament.service.js';
import { AuthenticationError, AuthorizationError } from "../errors/errors.js";
import {
    teamIdBodySchema,
    tournamentIdParamsSchema,
    userIdBodySchema,
    participantIdBodySchema
} from "../validators/shared.validator.js";
import {
    tournamentApprovalBodySchema,
    tournamentOrganizerBodySchema,
    tournamentUpdateBodySchema,
    tournamentCreateBodySchema,
    tournamentListQuerySchema,
} from "../validators/tournament.validator.js";
import {
    joinRequestStateUpdateBodySchema
} from "../validators/participant.validator.js"

async function createTournament(req: Request, res: Response, next: NextFunction) {
    const bodyResult = tournamentCreateBodySchema.safeParse(req.body);
    if (!bodyResult.success) {
        const errors = z.treeifyError(bodyResult.error).properties;
        return res.status(400).json({ errors });
    }

    // This should not happen if auth middleware is used properly
    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const tournament = await TournamentService.handleCreateTournament(req.userId, bodyResult.data);
        return res.status(201).send({data: {tournament: tournament}});
    } catch (error) {
        return next(error);
    }
}

async function listApprovedTournaments(req: Request, res: Response, next: NextFunction){
    const queryResult = tournamentListQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
        const errors = z.treeifyError(queryResult.error).properties;
        return res.status(400).json({ errors });
    }

    try {
        const tournaments = await TournamentService.handleListApprovedTournaments(queryResult.data);
        return res.status(200).send({data: {tournaments: tournaments}})
    } catch (error) {
        return next(error);
    }
}

async function listPendingTournaments(_req: Request, res: Response, next: NextFunction){
    try {
        const tournaments = await TournamentService.handleListPendingTournaments();
        return res.status(200).send({data: {tournaments: tournaments}});
    } catch (error) {
        return next(error);
    }
}


async function getTournament(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {
    const validationResult = tournamentIdParamsSchema.safeParse(req.params);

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

async function listUnapprovedParticipants(
    req: Request<{ tournamentId: string }>,
    res: Response,
    next: NextFunction,
) {
    const validationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties;
        return res.status(400).json({ errors });
    }

    try {
        const participants = await TournamentService.handleListUnapprovedParticipants(
            validationResult.data.tournamentId,
        );
        return res.status(200).send({ data: { participants } });
    } catch (error) {
        return next(error);
    }
}

async function requestJoinUser(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {

    const validationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }
    const validTournamentId = validationResult.data.tournamentId;

    const bodyValidationResult = userIdBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        const errors = z.treeifyError(bodyValidationResult.error).properties;
        return res.status(400).json({ errors });
    }

    // this is only a form of defensive programming - this case should not happen if auth middleware was used properly
    if (!req.userId) {
        next(new AuthenticationError());
        return;
    }

    if (bodyValidationResult.data.userId !== req.userId) {
        next(new AuthorizationError());
        return;
    }

    try {
        await TournamentService.handleRequestJoinUser(validTournamentId, bodyValidationResult.data.userId);
        return res.status(201).send({ data: null });
    } catch (error) {
        next(error);
    }

}

async function requestJoinTeam(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {
    const validationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }
    const validTournamentId = validationResult.data.tournamentId;

    const bodyValidationResult = teamIdBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        const errors = z.treeifyError(bodyValidationResult.error).properties;
        return res.status(400).json({ errors });
    }

    // this is only a form of defensive programming - this case should not happen if auth middleware was used properly
    try {
        await TournamentService.handleRequestJoinTeam(validTournamentId, bodyValidationResult.data.teamId);
        return res.status(201).send();
    } catch (error) {
        next(error);
    }
}

async function generateTournamentBracket(
    req: Request<{ tournamentId: string }>,
    res: Response,
    next: NextFunction,
) {
    const paramsValidationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    try {
        const matches = await TournamentService.handleGenerateTournamentBracket(
            paramsValidationResult.data.tournamentId,
        );
        return res.status(201).send({ data: { matches } });
    } catch (error) {
        return next(error);
    }
}

async function updateTournament(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {
    let paramsValidationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        const errors = z.treeifyError(paramsValidationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }
    const validTournamentId = paramsValidationResult.data.tournamentId;

    let bodyValidationResult = tournamentUpdateBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await TournamentService.handleUpdateTournament(validTournamentId, bodyValidationResult.data);
        return res.status(200).send({ data });
    } catch (error) {
        next(error);
    }
}

async function updateTournamentApproval(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = tournamentApprovalBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await TournamentService.handleUpdateTournamentApproval(
            paramsValidationResult.data.tournamentId,
            bodyValidationResult.data.permissionRequestState,
        );
        return res.status(200).send({ data });
    } catch (error) {
        next(error);
    }
}

async function updateTournamentOrganizer(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = tournamentOrganizerBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await TournamentService.handleUpdateTournamentOrganizer(
            paramsValidationResult.data.tournamentId,
            bodyValidationResult.data.organizerId,
        );
        return res.status(200).send({ data });
    } catch (error) {
        next(error);
    }
}

async function updateJoinRequestState(req: Request<{ tournamentId: string }>, res: Response, next: NextFunction) {
    const paramsValidationResult = tournamentIdParamsSchema.safeParse(req.params);
    if (!paramsValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(paramsValidationResult.error).properties,
        });
    }

    const bodyValidationResult = joinRequestStateUpdateBodySchema.safeParse(req.body);
    if (!bodyValidationResult.success) {
        return res.status(400).json({
            errors: z.treeifyError(bodyValidationResult.error).properties,
        });
    }

    try {
        const data = await TournamentService.handleUpdateJoinRequestState(paramsValidationResult.data.tournamentId,
            bodyValidationResult.data.participantId,
            bodyValidationResult.data.joinRequestState
        );
        return res.status(200).send({ data });
    } catch (error) {
        next(error);
    }
}

export {
    createTournament,
    listApprovedTournaments,
    listPendingTournaments,
    getTournament,
    listUnapprovedParticipants,
    requestJoinUser,
    requestJoinTeam,
    generateTournamentBracket,
    updateTournament,
    updateTournamentApproval,
    updateTournamentOrganizer,
    updateJoinRequestState
};