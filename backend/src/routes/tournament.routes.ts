import { Router } from "express";
import * as TournamentController from '../controllers/tournament.controller.js';
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";
import {
    tournamentApprovalPermissionMiddleware,
    tournamentOrganizerPermissionMiddleware,
    tournamentUpdatePermissionMiddleware,
} from "../middleware/tournamentAuthorization.middleware.js";

const tournamentRouter = Router();

tournamentRouter.get(
    '/:tournamentId', 
    TournamentController.getTournament
);
tournamentRouter.post(
    '/request-join-user/:tournamentId',
    authenticationMiddleware,
    TournamentController.requestJoinUser,
);
tournamentRouter.post(
    '/request-join-team/:tournamentId',
    authenticationMiddleware,
    TournamentController.requestJoinTeam
);
tournamentRouter.patch( // update route for general tournament info
    '/:tournamentId',
    authenticationMiddleware,
    tournamentUpdatePermissionMiddleware,
    TournamentController.updateTournament
);
tournamentRouter.patch(
    '/:tournamentId/approval',
    authenticationMiddleware,
    tournamentApprovalPermissionMiddleware,
    TournamentController.updateTournamentApproval
);
tournamentRouter.patch(
    '/:tournamentId/organizer',
    authenticationMiddleware,
    tournamentOrganizerPermissionMiddleware,
    TournamentController.updateTournamentOrganizer
);

export default tournamentRouter;