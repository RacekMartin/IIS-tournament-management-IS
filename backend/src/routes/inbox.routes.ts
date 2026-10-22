import { Router } from "express";
import * as InboxController from "../controllers/inbox.controller.js";
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";

// Mounted at /api/v1/messages. Authentication is pending frontend support, so
// the user id is read from the path for now.
const inboxRouter = Router();

inboxRouter.get(
    "/:userId",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    InboxController.getInbox,
);
inboxRouter.patch(
    "/:messageId/seen/:userId",
    // TODO(auth): enable once the frontend supports authentication.
    // authenticationMiddleware,
    InboxController.markSeen,
);

export default inboxRouter;
