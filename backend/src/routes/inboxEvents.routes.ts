import { Router } from "express";
import * as InboxEventsController from "../controllers/inboxEvents.controller.js";

// Mounted at /api/v1/events. EventSource cannot set custom headers, so there is
// no authentication middleware here. The query-param user id will be replaced
// by cookie-based auth once the frontend supports it.
const inboxEventsRouter = Router();

inboxEventsRouter.get("/", InboxEventsController.streamInbox);

export default inboxEventsRouter;
