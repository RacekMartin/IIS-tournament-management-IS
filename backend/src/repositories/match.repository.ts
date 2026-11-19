import { db } from "../../prisma/db.js";
import { RequestState } from "../generated/prisma/client.js";
import type { Prisma } from "../generated/prisma/client.js";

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

export { getMatchesForUser };
