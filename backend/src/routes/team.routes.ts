// Team routes, mounted by the orchestrator at /api/v1/team.
// Authentication and authorization are pending frontend support: the
// middleware imports are kept active but only referenced in the commented-out
// chain entries so they can be enabled without changing the handlers.
import { Router } from "express";
import * as TeamController from "../controllers/team.controller.js";
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";
import { uploadTeamLogo } from "../middleware/teamLogoUpload.middleware.js";
import {
    teamCreatorParamsPermissionMiddleware,
    teamLeaderOrCreatorParamsPermissionMiddleware,
    teamLeaderParamsPermissionMiddleware,
    teamMemberPermissionMiddleware,
} from "../middleware/teamAuthorization.middleware.js";

const teamRouter = Router();

teamRouter.get("/", TeamController.listTeams);

teamRouter.post(
    "/request-join",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    TeamController.requestJoinTeam,
);

teamRouter.delete(
    "/leave",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    // teamMemberPermissionMiddleware,
    TeamController.leaveTeam,
);

teamRouter.get("/:teamId", TeamController.getTeam);

teamRouter.put(
    "/:teamId",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    // teamLeaderOrCreatorParamsPermissionMiddleware,
    TeamController.updateTeam,
);

teamRouter.post(
    "/:teamId/logo",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    // teamLeaderOrCreatorParamsPermissionMiddleware,
    uploadTeamLogo,
    TeamController.uploadTeamLogo,
);

teamRouter.delete(
    "/:teamId",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    // teamCreatorParamsPermissionMiddleware,
    TeamController.deleteTeam,
);

teamRouter.post(
    "/:teamId/make-leader",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    // teamLeaderParamsPermissionMiddleware,
    TeamController.makeLeader,
);

teamRouter.post(
    "/:teamId/add-members",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    // teamLeaderParamsPermissionMiddleware,
    TeamController.addMember,
);

teamRouter.delete(
    "/:teamId/members/:userId",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    // teamLeaderParamsPermissionMiddleware,
    TeamController.removeMember,
);

export default teamRouter;
