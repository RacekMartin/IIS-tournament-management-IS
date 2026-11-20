import { makeApiRequest } from "./apiClient";
import type { TournamentDetail, TournamentParticipant } from "../models/tournament.js";

type ProtectedApiRequest = <T>(path: string, init?: RequestInit) => Promise<T>;

const tournamentPath = (tournamentId: number | string) =>
    `tournament/${encodeURIComponent(String(tournamentId))}`;


export async function getTournamentDetail(tournamentId: number | string): Promise<TournamentDetail> {
    const response = await makeApiRequest<{ tournament: TournamentDetail }>(tournamentPath(tournamentId));
    return response.tournament;
}

export function getUnapprovedTournamentParticipants(
    tournamentId: number,
    request: ProtectedApiRequest,
): Promise<TournamentParticipant[]> {
    return request<{ participants: TournamentParticipant[] }>(
        `${tournamentPath(tournamentId)}/participants/unapproved`,
    ).then(({ participants }) => participants);
}