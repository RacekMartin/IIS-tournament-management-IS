import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const nodeEnv = process.env.NODE_ENV;

if (nodeEnv !== "dev" && nodeEnv !== "production") {
	throw new Error('NODE_ENV must be set to "dev" or "production"');
}

const connectionString =
	nodeEnv === "production"
		? process.env.DATABASE_URL_PROD
		: process.env.DATABASE_URL_LOCAL;

if (!connectionString) {
	throw new Error(
		nodeEnv === "production"
			? "DATABASE_URL_PROD must be set"
			: "DATABASE_URL_LOCAL must be set",
	);
}

//! REMOVE MAX 1 before deploy !!!!!
const adapter = new PrismaPg({ connectionString, max: 1});

export const db = new PrismaClient({
	log: [{ emit: "event", level: "query" }],
	adapter,
});

db.$on("query", (event) => {
	if (nodeEnv === "dev" && event.duration >= 1_000) {
		console.warn(
			`[prisma] Slow query (${event.duration}ms): ${event.query}`,
		);
	}
});