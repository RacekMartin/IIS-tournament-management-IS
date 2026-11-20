import { makeApiRequest } from "./apiClient";
import type { TournamentDetail } from "../models/tournament.js";

const tournamentPath = (tournamentId: number | string) =>
    `tournament/${encodeURIComponent(String(tournamentId))}`;


export async function getTournamentDetail(tournamentId: number | string): Promise<TournamentDetail> {
    if (String(tournamentId).trim() === "" || String(tournamentId) === "undefined" || String(tournamentId) === "NaN") {
        throw new Error("Tournament ID is missing.");
    }

    const response = await makeApiRequest<{ tournament: TournamentDetail }>(tournamentPath(tournamentId));
    return response.tournament;
}