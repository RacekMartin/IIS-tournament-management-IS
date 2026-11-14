import { Router } from "express";
import * as InboxController from "../controllers/inbox.controller.js";
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";

// Mounted at /api/v1/messages. The authenticated user's ID comes from the
// authentication middleware, not from client-provided parameters.
const inboxRouter = Router();

inboxRouter.get(
    "/",
    authenticationMiddleware,
    InboxController.getInbox,
);
inboxRouter.patch(
    "/:messageId/seen",
    authenticationMiddleware,
    InboxController.markSeen,
);

export default inboxRouter;
