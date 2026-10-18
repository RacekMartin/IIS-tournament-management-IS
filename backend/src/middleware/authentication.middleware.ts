import type { NextFunction, Request, Response } from "express";
import { AuthenticationError, ServerError } from "../errors/errors.js";
import jwt, { type Secret } from 'jsonwebtoken';
import { getById } from "../repositories/user.repository.js";

const JWT_ACCESS_SECRET: Secret | undefined = process.env.JWT_ACCESS_SECRET;


export const authenticationMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (!JWT_ACCESS_SECRET) {
            throw new ServerError('JWT_ACCESS_SECRET is not configured');
        }

        const authHeader = req.headers.authorization;

        if (!authHeader) {
            throw new AuthenticationError('Unauthenticated - authorization header is missing');
        }

        const [scheme, accessToken, ...extraParts] = authHeader.trim().split(/\s+/);
        if (!scheme || scheme.toLowerCase() !== "bearer" || extraParts.length > 0) {
            throw new AuthenticationError('Unauthenticated - authorization scheme must be Bearer');
        }

        if (!accessToken) {
            throw new AuthenticationError('Unauthenticated - authorization credential is missing');
        }

        const payload = jwt.verify(accessToken, JWT_ACCESS_SECRET);
        if (typeof payload === "string" || typeof payload.userIdStr !== "string") {
            throw new AuthenticationError('Unauthenticated - access token has an invalid payload');
        }

        if (!payload.userIdStr) {
            throw new AuthenticationError('Unauthenticated - access token does not identify a user');
        }

        const userId = Number(payload.userIdStr);
        if (!Number.isInteger(userId) || userId <= 0) {
            throw new AuthenticationError('Unauthenticated - access token contains an invalid user ID');
        }

        if (!await getById(userId)) {
            throw new AuthenticationError('Unauthenticated - access token user no longer exists');
        }

        req.userId = userId;
        next();

    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            next(new AuthenticationError('Unauthenticated - access token is invalid, expired, or not yet valid'));
        } else {
            next(error);
        }
    }
}