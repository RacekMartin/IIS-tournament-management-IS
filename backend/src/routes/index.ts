import { Router } from "express";
import userRouter from "./user.routes.js";
import teamRouter from "./team.routes.js";
import authRouter from "./auth.routes.js";
import tournamentRouter from "./tournament.routes.js";
import inboxRouter from "./inbox.routes.js";
import inboxEventsRouter from "./inboxEvents.routes.js";
import { matchRouter } from "./match.routes.js";
import { errorMiddleware } from "../middleware/error.middleware.js";

const router = Router();

router.use("/users", userRouter);
router.use("/team", teamRouter);
router.use("/auth", authRouter);
router.use("/tournament", tournamentRouter);
router.use("/messages", inboxRouter);
router.use("/events", inboxEventsRouter);
router.use("/matches", matchRouter);

// error handling middleware
router.use(errorMiddleware);

export default router;
