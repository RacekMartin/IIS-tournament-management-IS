import { Router } from "express";
import * as TeamController from "../controllers/team.controller.js";
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";
import { teamMemberPermissionMiddleware } from "../middleware/teamAuthorization.middleware.js";

const teamRouter = Router();

teamRouter.post(
    "/request-join",
    authenticationMiddleware,
    TeamController.requestJoinTeam,
);
teamRouter.delete(
    "/leave",
    authenticationMiddleware,
    teamMemberPermissionMiddleware,
    TeamController.leaveTeam,
);

export default teamRouter;
