import z from "zod";

export const idSchema = z.coerce.number().int().positive();

export const tournamentIdParamsSchema = z.object({
    tournamentId: idSchema,
});

export const userIdBodySchema = z.object({
    userId: idSchema,
});

export const teamIdBodySchema = z.object({
    teamId: idSchema,
});

export const participantIdBodySchema = z.object({
    participantId: idSchema,
});