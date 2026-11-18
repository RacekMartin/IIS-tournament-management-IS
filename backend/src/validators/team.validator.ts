import z from "zod";
import { idSchema } from "./shared.validator.js";

export const teamIdParamsSchema = z.object({
    teamId: idSchema,
});

export const teamMemberParamsSchema = z.object({
    teamId: idSchema,
    userId: idSchema,
});

export const teamUpdateBodySchema = z.object({
    name: z.string().trim().min(1).max(50),
    description: z.string().trim().max(255).nullable().optional(),
});

export const teamMemberBodySchema = z.object({
    userId: idSchema,
});

export const teamJoinRequestBodySchema = z.object({
    teamId: idSchema,
});

export const teamJoinRequestDecisionBodySchema = z.object({
    joinRequestState: z.enum(["APPROVED", "REJECTED"]),
});

export type TeamJoinRequestDecision = z.infer<
    typeof teamJoinRequestDecisionBodySchema
>["joinRequestState"];

export const teamLeaveBodySchema = z.object({
    teamId: idSchema,
});

export type TeamUpdateInput = z.infer<typeof teamUpdateBodySchema>;
