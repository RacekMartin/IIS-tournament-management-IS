import * as MatchRepository from "../repositories/match.repository.js";
import { ServerError } from "../errors/errors.js";


async function handleListUsersMatches(userId: number) {
    try {
        return await MatchRepository.getMatchesForUser(userId);
    } catch {
        throw new ServerError("failed to retrieve user matches");
    }
}


export { handleListUsersMatches }