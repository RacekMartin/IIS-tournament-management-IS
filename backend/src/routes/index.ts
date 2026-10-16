import {Router} from "express"
import authRouter from "./auth.routes.js";
import { errorMiddleware } from "../middleware/error.middleware.js";


const router = Router();

router.use('/auth', authRouter);


// error handling middleware
router.use(errorMiddleware);

export default router;