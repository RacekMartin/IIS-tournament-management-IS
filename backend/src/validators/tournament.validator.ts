import z from "zod";
import { RequestState } from "../generated/prisma/enums.js";

export const tournamentUpdateBodySchema = z.object({
    name: z.string().trim().min(1).max(50),
    description: z.string().max(500),
    startAt: z.iso.datetime({ offset: true }).transform(value => new Date(value)),
    isTeamTournament: z.boolean(),
    maxParticipants: z.number().int().positive(),
    teamSize: z.number().int().positive().nullable(),
    autoApproveOn: z.boolean(),
}).partial().strict().refine(
    data => Object.keys(data).length > 0,
    { message: "At least one field must be provided" },
);

export const tournamentApprovalBodySchema = z.object({
    permissionRequestState: z.enum(RequestState),
}).strict();

export const tournamentOrganizerBodySchema = z.object({
    organizerId: z.number().int().positive().nullable(),
}).strict();

export type TournamentUpdateInput = z.infer<typeof tournamentUpdateBodySchema>;