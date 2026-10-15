import bcrypt from 'bcrypt';
import jwt, { type Secret } from 'jsonwebtoken';
import * as UserRepository from '../repositories/user.repository.js'
import { ConflictError, ServerError, ValidationError } from '../errors/errors.js';
import { type RegisterInput } from '../validators/auth.validator.js';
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

async function provideRefreshJWT() {

}

async function provideAccessJWT() {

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
        return user;
    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
            throw new ConflictError('db constraints failed');
        }
        throw new ServerError('password hashing failed')
    }
}

async function handleLogin() {
    
}

export { handleRegistration };