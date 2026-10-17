import z, { number } from "zod";

export const getTournamentSchema = z.object({
    tournamentId: z.number().positive()
});

export type GetTournamentParams = z.infer<typeof getTournamentSchema>;