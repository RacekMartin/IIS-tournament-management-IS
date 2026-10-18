import { id } from "zod/locales";
import { db } from "../../prisma/db.js";

export interface UserCreateData {
    firstName: string,
    lastName: string,
    email: string,
    passwordHash: string
};

async function create(data: UserCreateData) {
    const user = await db.user.create({
        data,
        select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            isAdmin: true,
        },
    });
    return user;
}

async function getByEmail(email: string) {
    const user = await db.user.findFirst({
        where: { email },
    });
    return user;
}

async function getById(id: number) {
    const user = db.user.findFirst({
        where: { id },
    });
    return user;
}

export { getByEmail, getById, create }