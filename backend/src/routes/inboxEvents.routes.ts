import { Router } from "express";
import * as InboxEventsController from "../controllers/inboxEvents.controller.js";
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";

// The frontend uses authenticated fetch streaming because native EventSource
// cannot set a Bearer authorization header.
const inboxEventsRouter = Router();

inboxEventsRouter.get("/", authenticationMiddleware, InboxEventsController.streamInbox);

export default inboxEventsRouter;
