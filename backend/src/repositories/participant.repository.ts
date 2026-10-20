import { db } from "../../prisma/db.js";
import { RequestState } from "../generated/prisma/client.js";
import { NotFoundError } from "../errors/errors.js";

async function updateJoinRequestState(tournamentId: number, participantId: number, joinRequestState: RequestState) {
    const participant = await db.participant.updateMany({
        where: { tournamentId, participantId },
        data: { joinRequestState },
    });

    if (participant.count === 0) {
        throw new NotFoundError("participant not found");
    }

    return participant;
}

export { updateJoinRequestState };