import { Router, type Request, type Response, type NextFunction } from 'express';
import * as AuthController from '../controllers/auth.controller.js'
import { authenticationMiddleware } from '../middleware/authentication.middleware.js';

const authRouter = Router();

authRouter.post('/register', AuthController.register);
authRouter.post('/login', AuthController.login);
authRouter.post('/logout', AuthController.logout);
authRouter.post('/refresh', AuthController.refresh);
authRouter.get('/me', authenticationMiddleware, AuthController.getCurrentUser);

export default authRouter;
