import { Router } from "express";
import * as TournamentController from '../controllers/tournament.controller.js';
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";
import { tournamentAdminMiddleware } from "../middleware/tournamentAdmin.middleware.js";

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
tournamentRouter.patch(
    '/:tournamentId',
    authenticationMiddleware,
    tournamentAdminMiddleware,
    TournamentController.updateTournament
);

export default tournamentRouter;