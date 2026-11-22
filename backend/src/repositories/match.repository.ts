import { db } from "../../prisma/db.js";
import { RequestState } from "../generated/prisma/client.js";
import type { Prisma } from "../generated/prisma/client.js";
import { ConflictError, NotFoundError } from "../errors/errors.js";

async function getMatchesForUser(userId: number) {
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

    const userMatchWhere = {
        OR: [
            { sideA: { is: participantForUser } },
            { sideB: { is: participantForUser } },
        ],
    } satisfies Prisma.MatchWhereInput;
    const select = {
        round: true,
        position: true,
        startAt: true,
        lengthMinutes: true,
        sideAPts: true,
        sideBPts: true,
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
                    },
                },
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
                    },
                },
            },
        },
    } satisfies Prisma.MatchSelect;

    const now = new Date();
    const [upcoming, results] = await Promise.all([
        db.match.findMany({
            where: {
                AND: [userMatchWhere, { startAt: { gte: now } }],
            },
            orderBy: { startAt: "asc" },
            select,
        }),
        db.match.findMany({
            where: {
                AND: [userMatchWhere, { startAt: { lt: now } }],
            },
            orderBy: { startAt: "desc" },
            select,
        }),
    ]);

    return {
        upcoming,
        results,
    };
}

async function updateMatchScore(
    tournamentId: number,
    round: number,
    position: number,
    side: "A" | "B",
    points: number,
) {
    const match = await db.match.findUnique({
        where: {
            tournamentId_round_position: { tournamentId, round, position },
        },
    });

    if (!match) {
        throw new NotFoundError("match not found");
    }
    if ((side === "A" && match.sideAId === null) || (side === "B" && match.sideBId === null)) {
        throw new ConflictError("cannot assign a score to an empty match side");
    }

    return db.match.update({
        where: {
            tournamentId_round_position: { tournamentId, round, position },
        },
        data: side === "A" ? { sideAPts: points } : { sideBPts: points },
    });
}

export { getMatchesForUser, updateMatchScore };
