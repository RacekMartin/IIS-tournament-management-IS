import z from "zod";
import { RequestState, TournamentState } from "../generated/prisma/enums.js";

export const tournamentCreateBodySchema = z.object({
    name: z.string().trim().min(1).max(50),
    description: z.string().trim().max(500).nullable().optional(),
    startAt: z.iso.datetime({ offset: true }).transform(value => new Date(value)),
    isTeamTournament: z.boolean(),
    maxParticipants: z.number().int().min(2).max(256),
    teamSize: z.number().int().positive().nullable().optional(),
    autoApproveOn: z.boolean().optional(),
}).strict();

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

export const tournamentListQuerySchema = z.object({
    // The other criteria is APPROVED and PENDING tournaments but this is handled
    // directly in the repository and service functions so doesnt have to be checked
    search: z.string().trim().max(50).optional(),
    state: z.enum(TournamentState).optional(),
});

export const tournamentApprovalBodySchema = z.object({
    permissionRequestState: z.enum([RequestState.APPROVED, RequestState.REJECTED]),
}).strict();

export const tournamentOrganizerBodySchema = z.object({
    organizerId: z.number().int().positive().nullable(),
}).strict();

export type TournamentListQuery = z.infer<typeof tournamentListQuerySchema>;
export type TournamentCreateInput = z.infer<typeof tournamentCreateBodySchema>;
export type TournamentUpdateInput = z.infer<typeof tournamentUpdateBodySchema>;
