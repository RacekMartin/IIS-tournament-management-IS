import * as MatchRepository from "../repositories/match.repository.js";
import * as InboxService from "../services/inbox.service.js";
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
    const updatedMatch = await MatchRepository.updateMatchScore(tournamentId, round, position, side, points);

    // the score is already saved at this point, a failed notification
    // should not turn the whole request into an error
    try {
        await InboxService.notifyParticipantsAboutScheduleChange(tournamentId);
    } catch (error) {
        console.error(`failed to send schedule change notifications for tournament ${tournamentId}`, error);
    }

    return updatedMatch;
}

export { handleListUsersMatches, handleUpdateMatchScore };