import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const connectionString = process.env.IS_DEV ? process.env.DATABASE_URL_LOCAL: process.env.DATABASE_URL_PROD;

if (!connectionString) {
	throw new Error("DATABASE_URL must be set");
}

const adapter = new PrismaPg({ connectionString });

export const db = new PrismaClient({ adapter });