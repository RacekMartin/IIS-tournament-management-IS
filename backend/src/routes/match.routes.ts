import { Router } from "express";
import * as MatchController from "../controllers/match.controller.js"
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";

const matchRouter = Router();

matchRouter.get('/:userId',
    authenticationMiddleware,
    MatchController.listUsersMatches
);

export { matchRouter }