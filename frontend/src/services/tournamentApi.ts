import { makeApiRequest } from "./apiClient";
import type { Tournament, TournamentDetail, TournamentState } from "../models/tournament.js";

export type TournamentListItem = {
    id: number;
    name: string;
    startAt: string;
    state: TournamentState;
    isTeamTournament: boolean;
    maxParticipants: number;
    _count: { participants: number };
};

// Converts the data sent from BE into form desired by model and viewmodel
export function toTournament(item: TournamentListItem): Tournament {
    return {
        id: item.id,
        name: item.name,
        startAt: item.startAt,
        state: item.state,
        isTeamTournament: item.isTeamTournament,
        maxParticipants: item.maxParticipants,
        participantsCount: item._count.participants, // This is the motive
    };
}

// GET /tournament?search=...&state=...
export async function getTournaments(search: string, state: string): Promise<Tournament[]> {
    const params = new URLSearchParams();
    if (search.trim() !== "") {
        params.set("search", search.trim());
    }
    if (state !== "") {
        params.set("state", state);
    }

    const query = params.toString();
    const path = query === "" ? "tournament" : "tournament?" + query;

    const response = await makeApiRequest<{ tournaments: TournamentListItem[] }>(path);

    return response.tournaments.map(toTournament);
}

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