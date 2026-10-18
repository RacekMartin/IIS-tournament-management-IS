import { ConflictError, NotFoundError, ServerError } from '../errors/errors.js';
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

async function handleRequestJoinUser(tournamentId: number, userId: number) {

    const data = await TournamentRepository.getParticipantCountAndLimit(tournamentId);

    if (!data) {
        throw new NotFoundError('tournament not found');
    }
    
    if (data._count.participants >= data.maxParticipants) {
        throw new ConflictError('maximum number of participants reached');
    }

    const participantReq = await TournamentRepository.createUserParticipantionRequest(tournamentId, userId);

    if (!participantReq) {
        throw new ServerError('unable to create participation request');
    }
}


export { handleGetTournament, handleRequestJoinUser };