import { Router } from "express";
import * as MatchController from "../controllers/match.controller.js"
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";
import { organizerOrHigherPermissionMiddleware } from "../middleware/tournamentAuthorization.middleware.js";

const matchRouter = Router();

matchRouter.get('/:userId',
    authenticationMiddleware,
    MatchController.listUsersMatches
);

matchRouter.patch(
    '/:tournamentId/:round/:position/score',
    authenticationMiddleware,
    organizerOrHigherPermissionMiddleware,
    MatchController.updateMatchScore,
);

export { matchRouter }