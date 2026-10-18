import { Router } from "express";
import usersRouter from "./users.js";
import teamsRouter from "./teams.js";
import authRouter from "./auth.routes.js";

import tournamentRouter from "./tournament.routes.js";
import teamRouter from "./team.routes.js";
import eventsRouter from "./events.js";
import messagesRouter from "./messages.js";
import { errorMiddleware } from "../middleware/error.middleware.js";

const router = Router();

router.use("/users", usersRouter);
router.use("/teams", teamsRouter);
router.use('/auth', authRouter);
router.use('/tournament', tournamentRouter);
router.use('/team', teamRouter);
router.use("/events", eventsRouter);
router.use("/messages", messagesRouter);

// error handling middleware
router.use(errorMiddleware);

export default router;

