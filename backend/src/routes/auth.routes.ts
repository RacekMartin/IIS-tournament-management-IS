import { Router } from 'express'
import * as AuthController from '../controllers/auth.controller.js'

const authRouter = Router();

authRouter.post('/register', AuthController.register);
authRouter.post('/login');
authRouter.post('/logout');
authRouter.post('/refresh');

export default authRouter;