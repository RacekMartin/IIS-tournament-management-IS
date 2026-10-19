import { Router } from "express";
import * as TournamentController from '../controllers/tournament.controller.js';
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";
import { teamLeaderPermissionMiddleware } from "../middleware/teamAuthorization.middleware.js";
import {
    adminOnlyPermissionMiddleware,
    creatorOrAdminPermissionMiddleware,
    organizerOrHigherPermissionMiddleware,
} from "../middleware/tournamentAuthorization.middleware.js";

const tournamentRouter = Router();

tournamentRouter.get(
    '/:tournamentId', 
    TournamentController.getTournament
);
tournamentRouter.post(
    '/:tournamentId/request-join-user',
    authenticationMiddleware,
    TournamentController.requestJoinUser,
);
tournamentRouter.post(
    '/:tournamentId/request-join-team',
    authenticationMiddleware,
    teamLeaderPermissionMiddleware,
    TournamentController.requestJoinTeam
);
tournamentRouter.post(
    '/:tournamentId/approve-join',
    authenticationMiddleware,
    organizerOrHigherPermissionMiddleware,
    TournamentController.approveJoin
);
tournamentRouter.patch( // update route for general tournament info
    '/:tournamentId',
    authenticationMiddleware,
    organizerOrHigherPermissionMiddleware,
    TournamentController.updateTournament
);
tournamentRouter.patch(
    '/:tournamentId/approval',
    authenticationMiddleware,
    adminOnlyPermissionMiddleware,
    TournamentController.updateTournamentApproval
);
tournamentRouter.patch(
    '/:tournamentId/organizer',
    authenticationMiddleware,
    creatorOrAdminPermissionMiddleware,
    TournamentController.updateTournamentOrganizer
);

export default tournamentRouter;