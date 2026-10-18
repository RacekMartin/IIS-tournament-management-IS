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

        if (!authHeader) { // missing header
            throw new AuthenticationError();
        }

        if (!authHeader.startsWith("Bearer ")) { // incorrect auth header format
            throw new AuthenticationError();
        }

        const accessToken = authHeader.split(" ")[1];

        if (!accessToken) { // missing token
            throw new AuthenticationError();
        }

        const payload = jwt.verify(accessToken, JWT_ACCESS_SECRET);
        if (typeof payload === "string" || typeof payload.userIdStr !== "string") { // incorrect payload format
            throw new AuthenticationError();
        }

        if (!payload.userIdStr) {
            throw new AuthenticationError();
        }

        const userId = Number(payload.userIdStr);
        if (!Number.isInteger(userId)) {
            throw new AuthenticationError();
        }

        if (!await getById(userId)) {
            throw new AuthenticationError();
        }

        req.userId = Number(payload.userIdStr);
        next();

    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            next(new AuthenticationError());
        } else {
            next(error);
        }
    }
}