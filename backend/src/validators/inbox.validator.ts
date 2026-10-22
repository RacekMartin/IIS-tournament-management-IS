import z from "zod";
import { idSchema } from "./shared.validator.js";

export const inboxParamsSchema = z.object({
    userId: idSchema,
});

export const messageSeenParamsSchema = z.object({
    messageId: idSchema,
    userId: idSchema,
});

export const eventsQuerySchema = z.object({
    userId: idSchema,
});
