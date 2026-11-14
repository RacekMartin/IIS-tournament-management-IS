import bcrypt from 'bcrypt';
import { createHash } from 'crypto';
import jwt, { type Secret } from 'jsonwebtoken';
import * as UserRepository from '../repositories/user.repository.js';
import * as RefreshTokenRepository from '../repositories/refreshToken.repository.js';
import { AppError, AuthenticationError, ConflictError, ServerError, ValidationError } from '../errors/errors.js';
import { type LoginInput, type RegisterInput } from '../validators/auth.validator.js';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

const SALT_ROUNDS: number = 12;
const JWT_ACCESS_SECRET: Secret | undefined = process.env.JWT_ACCESS_SECRET;
const JWT_REFRESH_SECRET: Secret | undefined = process.env.JWT_REFRESH_SECRET;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

type Tokens = {
    refreshToken: string
    accessToken: string
};


async function handleRegistration(userData: RegisterInput) {

    if (userData.password !== userData.passwordConfirm) {
        throw new ValidationError('user password confirm failed');
    }

    if (await UserRepository.getByEmail(userData.email)) {
        throw new ConflictError('user already exists');
    }

    try {
        const passHash: string = await bcrypt.hash(userData.password, SALT_ROUNDS);

        const user = await UserRepository.create({
            firstName: userData.firstName,
            lastName: userData.lastName,
            email: userData.email,
            passwordHash: passHash,
        });

        const tokens: Tokens | undefined = await provideTokens(user.id);
        if (!tokens) {
            throw new ServerError('failed to create token in registration');
        }

        return {
            user,
            refreshToken: tokens.refreshToken,
            accessToken: tokens.accessToken,
        }
    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
            throw new ConflictError('db constraints failed');
        }
        throw new ServerError('registration failed due to a server error');
    }
}

async function handleLogin(userData: LoginInput) {

    const user = await UserRepository.getByEmail(userData.email);

    if (!user) {
        throw new AuthenticationError();
    }

    if (!await bcrypt.compare(userData.password, user.passwordHash)) {
        throw new AuthenticationError();
    }

    const tokens = await provideTokens(user.id);

    return {
        user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            isAdmin: user.isAdmin
        },
        refreshToken: tokens.refreshToken,
        accessToken: tokens.accessToken,
    }

}

async function handleLogout(refreshToken: string) {
    try {
        if (!JWT_REFRESH_SECRET) {
            throw new ServerError('JWT_REFRESH_SECRET is not configured');
        }

        jwt.verify(refreshToken, JWT_REFRESH_SECRET);
        const tokenHash = hashToken(refreshToken);

        await RefreshTokenRepository.revokeToken(tokenHash);

    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            throw new AuthenticationError();
        } else if (error instanceof AppError) {
            throw error;
        } else {
            throw new ServerError('logout failed');
        }
    }
}

async function handleRefresh(refreshToken: string | undefined) {
    if (!refreshToken) {
        throw new AuthenticationError();
    }

    try {
        if (!JWT_REFRESH_SECRET) {
            throw new ServerError('JWT_REFRESH_SECRET is not configured');
        }

        jwt.verify(refreshToken, JWT_REFRESH_SECRET);

        const tokenHash = hashToken(refreshToken);
        const dbToken = await RefreshTokenRepository.getByHash(tokenHash);

        if (!dbToken || dbToken.expiresAt <= new Date(Date.now())) {
            throw new AuthenticationError();
        } else if (dbToken.revoked) { // possible token hijack - revoke all tokens for safety
            await RefreshTokenRepository.revokeAllUsersTokens(dbToken.userId);
            throw new AuthenticationError();
        }

        await RefreshTokenRepository.revokeToken(tokenHash);

        return await provideTokens(dbToken.userId);
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            throw new AuthenticationError();
        } else if (error instanceof AppError) {
            throw error; // propagate thrown error from the try block to the controller
        }
    }
}

async function handleGetCurrentUser(userId: number) {
    const user = await UserRepository.getCurrentUserById(userId);
    if (!user || user.isDeleted) {
        throw new AuthenticationError();
    }

    return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isAdmin: user.isAdmin,
    };
}

// HELPERS

async function provideTokens(userId: number) {
    const userIdStr = userId.toString();

    if (!JWT_REFRESH_SECRET) {
        throw new ServerError('JWT_REFRESH_SECRET is not configured');
    }

    const refreshToken = jwt.sign({ userIdStr }, JWT_REFRESH_SECRET, { expiresIn: "15d" });
    await RefreshTokenRepository.create(hashToken(refreshToken), userId);

    if (!JWT_ACCESS_SECRET) {
        throw new ServerError('JWT_ACCESS_SECRET is not configured');
    }

    // same thing as with the refresh token
    const accessToken = jwt.sign({ userIdStr }, JWT_ACCESS_SECRET, { expiresIn: "15m" });

    return { refreshToken, accessToken }
}

export { handleRegistration, handleLogin, handleLogout, handleRefresh, handleGetCurrentUser };
