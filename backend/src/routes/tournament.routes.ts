import { Router } from "express";
import * as TournamentController from '../controllers/tournament.controller.js';

import { authenticationMiddleware } from "../middleware/authentication.middleware.js";
import { teamLeaderPermissionMiddleware } from "../middleware/teamAuthorization.middleware.js";
import { adminOnlyPermissionMiddleware as globalAdminOnlyPermissionMiddleware } from "../middleware/userAuthorization.middleware.js";
import {
    adminOnlyPermissionMiddleware,
    creatorOrAdminPermissionMiddleware,
    organizerOrHigherPermissionMiddleware,
} from "../middleware/tournamentAuthorization.middleware.js";

const tournamentRouter = Router();

// Tournament creation
tournamentRouter.post(
    '/',
    authenticationMiddleware,
    TournamentController.createTournament,
);

// List of approved tournaments with possible filters in query
// Requires no middleware - the list is available to unregisterred user
tournamentRouter.get(
    '/',
    TournamentController.listApprovedTournaments,
);

// List of tournaments waiting for approval
tournamentRouter.get(
    '/pending',
    authenticationMiddleware,
    globalAdminOnlyPermissionMiddleware,
    TournamentController.listPendingTournaments,
);

// Show tournament detail + "pavouk"
tournamentRouter.get(
    '/:tournamentId',
    TournamentController.getTournament
);

tournamentRouter.get(
    '/:tournamentId/participants/unapproved',
    authenticationMiddleware,
    organizerOrHigherPermissionMiddleware,
    TournamentController.listUnapprovedParticipants,
);

// To fetch only: CREATED, IN_PROGRESS, ENDED, CANCELLED torunaments
tournamentRouter.get(
    '/:tornamentState',
    TournamentController.getTournament
);

// To fetch only:  APPROVED, REJECTED, UNHANDLED torunaments
tournamentRouter.get(
    '/:tornamentRequestState',
    TournamentController.getTournament
);

// user wants to join a user-only tournament
tournamentRouter.post(
    '/:tournamentId/request-join-user',
    authenticationMiddleware,
    TournamentController.requestJoinUser,
);

// team wants to join a team-only tournament
tournamentRouter.post(
    '/:tournamentId/request-join-team',
    authenticationMiddleware,
    teamLeaderPermissionMiddleware,
    TournamentController.requestJoinTeam
);

tournamentRouter.post(
    '/:tournamentId/bracket',
    authenticationMiddleware,
    organizerOrHigherPermissionMiddleware,
    TournamentController.generateTournamentBracket
);

// Fetch tournament participants (teams or users) based on join request state
tournamentRouter.patch(
    '/:tournamentId/participants/join-request-state',
    authenticationMiddleware,
    organizerOrHigherPermissionMiddleware,
    TournamentController.updateJoinRequestState
);

// update route for general tournament info
tournamentRouter.patch(
    '/:tournamentId',
    authenticationMiddleware,
    organizerOrHigherPermissionMiddleware,
    TournamentController.updateTournament
);

// Admin approves tournament
tournamentRouter.patch(
    '/:tournamentId/approval',
    authenticationMiddleware,
    adminOnlyPermissionMiddleware,
    TournamentController.updateTournamentApproval
);

// Promote user to organizer of tournament
tournamentRouter.patch(
    '/:tournamentId/organizer',
    authenticationMiddleware,
    creatorOrAdminPermissionMiddleware,
    TournamentController.updateTournamentOrganizer
);

export default tournamentRouter;