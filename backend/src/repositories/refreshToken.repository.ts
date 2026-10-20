import { db } from "../../prisma/db.js";

const EXPIRES_AT_MS = 15 * 24 * 60 * 60 * 1000;

async function create(tokenHash: string, userId: number) {
    const token = await db.refreshToken.create({
        data: {
            hash: tokenHash,
            expiresAt: new Date(Date.now() + EXPIRES_AT_MS),
            user: {
                connect: { id: userId }
            }
        }
    });

    return token;
}

async function getByHash(tokenHash: string) {
    const token = await db.refreshToken.findFirst({
        where: {
            hash: tokenHash
        }
    });

    return token;
}

// use when you want to revoke only one token
async function revokeToken(tokenHash: string) {
    await db.refreshToken.updateMany({
        where: { hash: tokenHash, revoked: false },
        data: { revoked: true },
    });
}

// use only when a passed refresh token was already revoked - possible token hijack
async function revokeAllUsersTokens(userId: number) {
    await db.refreshToken.updateMany({
        where: { userId, revoked: false },
        data: { revoked: true },
    });
}

export { create, revokeToken, revokeAllUsersTokens, getByHash };