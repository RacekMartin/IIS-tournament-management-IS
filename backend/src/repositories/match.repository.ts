import { db } from "../../prisma/db.js";
import { RequestState } from "../generated/prisma/client.js";
import type { Prisma } from "../generated/prisma/client.js";

async function getUpcomingMatchesForUser(userId: number) {
    const participantForUser = {
        OR: [
            {
                userId,
                joinRequestState: RequestState.APPROVED,
            },
            {
                joinRequestState: RequestState.APPROVED,
                team: {
                    is: {
                        isDeleted: false,
                        members: {
                            some: {
                                userId,
                                joinRequestState: RequestState.APPROVED,
                            },
                        },
                    },
                },
            },
        ],
    } satisfies Prisma.ParticipantWhereInput;

    return db.match.findMany({
        where: {
            AND: [
                {
                    startAt: {
                        gte: new Date(),
                    },
                },
                {
                    OR: [
                        { sideA: { is: participantForUser } },
                        { sideB: { is: participantForUser } },
                    ],
                },
            ],
        },
        orderBy: {
            startAt: "asc",
        },
        select: {
            round: true,
            position: true,
            startAt: true,
            lengthMinutes: true,
            tournament: {
                select: {
                    id: true,
                    name: true,
                    isTeamTournament: true,
                },
            },
            sideA: {
                select: {
                    team: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                    user: {
                        select: {
                            lastName: true,
                        }
                    }
                },
            },
            sideB: {
                select: {
                    team: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                    user: {
                        select: {
                            lastName: true,
                        }
                    }
                },
            },
        },
    });
}

export { getUpcomingMatchesForUser };
