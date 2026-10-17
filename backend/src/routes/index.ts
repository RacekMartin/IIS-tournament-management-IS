
import { Router } from "express";
import usersRouter from "./users.js";
import teamsRouter from "./teams.js";
import authRouter from "./auth.routes.js";
import { errorMiddleware } from "../middleware/errorMiddleware.js";

const router = Router();

router.use("/users", usersRouter);
router.use("/teams", teamsRouter);
router.use('/auth', authRouter);

const router = Router();

router.use('/auth', authRouter);


// error handling middleware
router.use(errorMiddleware);

export default router;

