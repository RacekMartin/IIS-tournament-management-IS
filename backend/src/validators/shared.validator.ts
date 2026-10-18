import z from "zod";

export const idSchema = z.object({
    tournamentId: z.coerce.number().int().positive()
});

export type idSchema = z.infer<typeof idSchema>;