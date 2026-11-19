import * as MatchRepository from "../repositories/match.repository.js";
import { NotFoundError } from "../errors/errors.js";


async function handleListUsersMatches(userId: number) {
    try {
        const upcomingMatches = await MatchRepository.getUpcomingMatchesForUser(userId);

        if (!upcomingMatches) {
            throw new NotFoundError(`unable to fetch upcoming matches for user ${userId}`);
        }

        return upcomingMatches;
    } catch (error) {
        throw error;
    }
}


export { handleListUsersMatches }