// Team routes, mounted by the orchestrator at /api/v1/team.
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
    "/",
    authenticationMiddleware,
    TeamController.createTeam,
);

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

teamRouter.get("/:teamId", TeamController.getTeam);

teamRouter.get(
    "/:teamId/membership",
    authenticationMiddleware,
    TeamController.getMyMembership,
);

teamRouter.get(
    "/:teamId/join-requests",
    authenticationMiddleware,
    teamLeaderOrCreatorParamsPermissionMiddleware,
    TeamController.listJoinRequests,
);

teamRouter.patch(
    "/:teamId/join-requests/:userId",
    authenticationMiddleware,
    teamLeaderOrCreatorParamsPermissionMiddleware,
    TeamController.updateJoinRequestState,
);

teamRouter.put(
    "/:teamId",
    authenticationMiddleware,
    teamLeaderOrCreatorParamsPermissionMiddleware,
    TeamController.updateTeam,
);

teamRouter.post(
    "/:teamId/logo",
    authenticationMiddleware,
    teamLeaderOrCreatorParamsPermissionMiddleware,
    uploadTeamLogo,
    TeamController.uploadTeamLogo,
);

teamRouter.delete(
    "/:teamId",
    authenticationMiddleware,
    teamCreatorParamsPermissionMiddleware,
    TeamController.deleteTeam,
);

teamRouter.post(
    "/:teamId/make-leader",
    authenticationMiddleware,
    teamLeaderParamsPermissionMiddleware,
    TeamController.makeLeader,
);

teamRouter.post(
    "/:teamId/add-members",
    authenticationMiddleware,
    teamLeaderParamsPermissionMiddleware,
    TeamController.addMember,
);

teamRouter.delete(
    "/:teamId/members/:userId",
    authenticationMiddleware,
    teamLeaderParamsPermissionMiddleware,
    TeamController.removeMember,
);

export default teamRouter;
