import bcrypt from 'bcrypt';
import jwt, { type Secret } from 'jsonwebtoken';
import * as UserRepository from '../repositories/user.repository.js';
import * as RefreshTokenRepository from '../repositories/refreshToken.repository.js';
import { AppError, AuthenticationError, ConflictError, ServerError, ValidationError } from '../errors/errors.js';
import { type LoginInput, type RegisterInput } from '../validators/auth.validator.js';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

const SALT_ROUNDS: number = 12;
const JWT_ACCESS_SECRET: Secret | undefined = process.env.JWT_ACCESS_SECRET;
const JWT_REFRESH_SECRET: Secret | undefined = process.env.JWT_REFRESH_SECRET;

// jwt secret checks
if (!JWT_ACCESS_SECRET) {
    throw new Error('JWT_ACCESS_SECRET is not configured');
}
if (!JWT_REFRESH_SECRET) {
    throw new Error('JWT_REFRESH_SECRET is not configured');
}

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
        throw new AuthenticationError('invalid credentials - email');
    }

    if (!await bcrypt.compare(userData.password, user.passwordHash)) {
        throw new AuthenticationError('invalid credentials - password');
    }

    const tokens: Tokens | undefined = await provideTokens(user.id);

    if (!tokens) {
        throw new ServerError('failed to create token in registration');
    }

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


// HELPERS

async function provideTokens(userId: number): Promise<Tokens | undefined> {
    const userIdStr = userId.toString();
    let refreshToken;
    // condition was used just because typescript had problems with JWT_REFRESH_SECRET being possibly undefined
    // even though it was checked right at the beginning of the file
    if (JWT_REFRESH_SECRET) {
        refreshToken = jwt.sign({ userIdStr }, JWT_REFRESH_SECRET, { expiresIn: "15d" });
        await RefreshTokenRepository.create(await bcrypt.hash(refreshToken, SALT_ROUNDS), userId);
    } else {
        return undefined;
    }

    let accessToken;
    // same thing as with the refresh token
    if (JWT_ACCESS_SECRET) {
        accessToken = jwt.sign({ userIdStr }, JWT_ACCESS_SECRET, { expiresIn: "15m" });
    } else {
        return undefined;
    }

    return {
        refreshToken,
        accessToken
    }
}

export { handleRegistration, handleLogin };