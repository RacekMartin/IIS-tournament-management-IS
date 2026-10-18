import { NotFoundError } from '../errors/errors.js';
import * as TournamentRepository from '../repositories/tournament.repository.js';

async function handleGetTournament(tournamentId: number) {
    try {
        const tournament = await TournamentRepository.getById(tournamentId);

        if (!tournament) {
            throw new NotFoundError(`tournament with ${tournamentId} id not found`);
        }

        return tournament;
    } catch (error) {
        throw error; // propagate errors thrown in repository layer
    }
}

async function handleRequestJoin(tournamentId: number, reqMadeById: number) {
    
}


export { handleGetTournament, handleRequestJoin };