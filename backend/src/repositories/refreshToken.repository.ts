import { db } from "../../prisma/db.js";

const EXPIRES_AT_MS = 15 * 24 * 60 * 60 * 1000;

async function create(tokenHash: string, userId: number) {
    const token = db.refreshToken.create({
        data: {
            hash: tokenHash,
            expiresAt: new Date(Date.now() + EXPIRES_AT_MS),
            user: {
                connect: {id: userId}
            }
        }
    });

    return token;
}


export {create};