import bcrypt from 'bcrypt';
import jwt, { type Secret } from 'jsonwebtoken';
import * as UserRepository from '../repositories/user.repository.js'
import { AuthenticationError, ConflictError, ServerError, ValidationError } from '../errors/errors.js';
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
        return {
            user,
            refreshToken: await provideRefreshJWT(),
            accessToken: await provideAccessJWT(),
        }
    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
            throw new ConflictError('db constraints failed');
        }
        throw new ServerError('password hashing failed')
    }
}

async function handleLogin(userData: LoginInput) {

    const user = await UserRepository.getByEmail(userData.email);
    if (!user) {
        throw new AuthenticationError('invalid credentials');
    }

    const providedPassHash = await bcrypt.hash(userData.password, SALT_ROUNDS);
    if (user.passwordHash !== providedPassHash) {
        throw new AuthenticationError('invalid credentials');
    }

    return {
        user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            isAdmin: user.isAdmin
        },
        refresToken: await provideRefreshJWT(),
        accessToken: await provideAccessJWT()
    }

}

async function provideRefreshJWT() {
    return 'refresh token placeholder'
}

async function provideAccessJWT() {
    return 'access token placeholder'
}

export { handleRegistration, handleLogin, provideAccessJWT, provideRefreshJWT };