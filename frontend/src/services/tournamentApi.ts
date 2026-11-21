import { makeApiRequest } from "./apiClient";
import type { TournamentDetail } from "../models/tournament.js";

const tournamentPath = (tournamentId: number | string) =>
    `tournament/${encodeURIComponent(String(tournamentId))}`;

const checkTournamentIdParam = (tournamentId: number | string) => 
    String(tournamentId).trim() === "" || String(tournamentId) === "undefined" || String(tournamentId) === "NaN"


export async function getTournamentDetail(tournamentId: number | string): Promise<TournamentDetail> {
    if (checkTournamentIdParam(tournamentId)) {
        throw new Error("Tournament ID is missing.");
    }

    const response = await makeApiRequest<{ tournament: TournamentDetail }>(tournamentPath(tournamentId));
    return response.tournament;
}