import { db } from "../../prisma/db.js";
import { NotFoundError } from "../errors/errors.js";

async function updateCanParticipate(tournamentId: number, participantId: number) {
    const participant = await db.participant.updateMany({
        where: { tournamentId, participantId },
        data: { canParticipate: true },
    });

    if (participant.count === 0) {
        throw new NotFoundError("participant not found");
    }

    return participant;
}

export { updateCanParticipate };