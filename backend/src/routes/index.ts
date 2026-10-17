import { Router } from "express"
import authRouter from "./auth.routes.js";
import tournamentRouter from "./tournament.routes.js";
import { errorMiddleware } from "../middleware/error.middleware.js";


const router = Router();

router.use('/auth', authRouter);
router.use('/tournament', tournamentRouter);


// error handling middleware
router.use(errorMiddleware);

export default router;