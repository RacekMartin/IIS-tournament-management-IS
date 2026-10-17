import { Router } from "express";
import usersRouter from "./users.js";
import teamsRouter from "./teams.js";

const router = Router();

router.use("/users", usersRouter);
router.use("/teams", teamsRouter);

export default router;
