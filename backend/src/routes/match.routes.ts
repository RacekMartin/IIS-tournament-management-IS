import { Router } from "express";
import * as MatchController from "../controllers/match.controller.js"
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";

const matchRouter = Router();

matchRouter.get('/:userId/upcoming',
    authenticationMiddleware,
    MatchController.listUsersUpcomingMatches
);

export { matchRouter }