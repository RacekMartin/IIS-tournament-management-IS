import * as MatchRepository from "../repositories/match.repository.js";
import { ServerError } from "../errors/errors.js";


async function handleListUsersMatches(userId: number) {
    try {
        return await MatchRepository.getMatchesForUser(userId);
    } catch {
        throw new ServerError("failed to retrieve user matches");
    }
}

async function handleUpdateMatchScore(
    tournamentId: number,
    round: number,
    position: number,
    side: "A" | "B",
    points: number,
) {
    return MatchRepository.updateMatchScore(tournamentId, round, position, side, points);
}

export { handleListUsersMatches, handleUpdateMatchScore };