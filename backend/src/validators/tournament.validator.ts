import z from "zod";

export const tournamentUpdateBodySchema = z.object({
    name: z.string().trim().min(1).max(50),
    description: z.string().max(500),
    startAt: z.iso.datetime({ offset: true }).transform(value => new Date(value)),
    isTeamTournament: z.boolean(),
    maxParticipants: z.number().int().positive(),
    teamSize: z.number().int().positive().nullable(),
    autoApproveOn: z.boolean(),
}).partial().refine(
    data => Object.keys(data).length > 0,
    { message: "At least one field must be provided" },
);

export type TournamentUpdateInput = z.infer<typeof tournamentUpdateBodySchema>;