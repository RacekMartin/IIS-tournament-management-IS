import z from "zod";

export const getTournamentSchema = z.object({
    tournamentId: z.number().int().positive()
});

export type GetTournamentParams = z.infer<typeof getTournamentSchema>;