import z from "zod";
import { idSchema } from "./shared.validator.js";

export const userIdParamsSchema = z.object({
    userId: idSchema,
});

export const userUpdateBodySchema = z.object({
    firstName: z.string().trim().min(1).max(50),
    lastName: z.string().trim().min(1).max(50),
    email: z.email().max(255),
});

export const userListQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),
});

export type UserUpdateInput = z.infer<typeof userUpdateBodySchema>;
