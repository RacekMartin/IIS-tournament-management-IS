import type { Response, Request, NextFunction } from 'express';
import z from 'zod';

import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from '../validators/auth.validator.js';
import * as AuthService from '../services/auth.service.js';
import { AuthenticationError, ServerError } from '../errors/errors.js';


async function register(req: Request, res: Response, next: NextFunction) {
    const validationResult = registerSchema.safeParse(req.body);

    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }

    const userData: RegisterInput = validationResult.data;

    try {
        const data = await AuthService.handleRegistration(userData);

        return res.status(200)
            .cookie("refreshToken", data.refreshToken, {
                path: '/api/v1/auth',
                secure: process.env.NODE_ENV === 'production',
                httpOnly: true,
                sameSite: 'strict',
                maxAge: 1296000000 // 15 days in ms
            })
            .send({
                data: {
                    user: data.user,
                    accessToken: data.accessToken
                }
            });
    } catch (error) {
        next(error);
    }
}

async function login(req: Request, res: Response, next: NextFunction) {
    const validationResult = loginSchema.safeParse(req.body);

    if (!validationResult.success) {
        const errors = z.treeifyError(validationResult.error).properties // provides a cleaner message
        return res.status(400).json({
            errors
        });
    }

    const userData: LoginInput = validationResult.data;

    try {
        const data = await AuthService.handleLogin(userData);
        return res.status(200)
            .cookie("refreshToken", data.refreshToken, {
                path: '/api/v1/auth',
                secure: process.env.NODE_ENV === 'production',
                httpOnly: true,
                sameSite: 'strict',
                maxAge: 1296000000 // 15 days in ms
            })
            .send({
                data: {
                    user: data.user,
                    accessToken: data.accessToken
                }
            });
    } catch (error) {
        next(error);
    }
}

async function logout(req: Request, res: Response, next: NextFunction) {
    try {
        const refreshToken: string | undefined = req.cookies.refreshToken;
        if (!refreshToken) { // user is basically logged out
            return res.status(200).send({data: {}});
        }

        await AuthService.handleLogout(refreshToken);

        return res.clearCookie('refreshToken', { path: '/api/v1/auth' }).status(200).send({data: {}});
    } catch (error) {
        next(error);
    }
}

async function refresh(req: Request, res: Response, next: NextFunction) {
    const refreshToken: string | undefined = req.cookies.refreshToken

    try {
        const tokens = await AuthService.handleRefresh(refreshToken);

        if (!tokens) {
            throw new ServerError('unable to provide tokens');
        }

        return res.status(200)
            .cookie("refreshToken", tokens.refreshToken, {
                path: '/api/v1/auth',
                secure: process.env.NODE_ENV === 'production',
                httpOnly: true,
                sameSite: 'strict',
                maxAge: 1296000000 // 15 days in ms
            })
            .send({
                data: {
                    accessToken: tokens.accessToken
                }
            });
    } catch (error) {
        next(error);
    }
}

async function getCurrentUser(req: Request, res: Response, next: NextFunction) {
    if (!req.userId) {
        return next(new AuthenticationError());
    }

    try {
        const data = await AuthService.handleGetCurrentUser(req.userId);
        return res.status(200).send({ data });
    } catch (error) {
        return next(error);
    }
}

export { register, login, logout, refresh, getCurrentUser };
