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
    return db.$transaction(async (tx) => {
        const where = {
            tournamentId_round_position: { tournamentId, round, position },
        };
        const match = await tx.match.findUnique({ where });

        if (!match) {
            throw new NotFoundError("match not found");
        }
        if ((side === "A" && match.sideAId === null) || (side === "B" && match.sideBId === null)) {
            throw new ConflictError("cannot assign a score to an empty match side");
        }

        const updatedMatch = await tx.match.update({
            where,
            data: side === "A" ? { sideAPts: points } : { sideBPts: points },
        });
        const matches = await tx.match.findMany({
            where: { tournamentId },
            orderBy: [{ round: "asc" }, { position: "asc" }],
        });
        const matchesByRound = new Map<number, typeof matches>();
        for (const tournamentMatch of matches) {
            const roundMatches = matchesByRound.get(tournamentMatch.round) ?? [];
            roundMatches.push(tournamentMatch);
            matchesByRound.set(tournamentMatch.round, roundMatches);
        }

        const matchKey = (matchRound: number, matchPosition: number) =>
            `${matchRound}:${matchPosition}`;
        const hasEntrantByMatch = new Map<string, boolean>();
        const advancingParticipantByMatch = new Map<string, number | null>();
        const finalRound = Math.max(...matches.map(({ round: matchRound }) => matchRound));

        for (let currentRound = 1; currentRound <= finalRound; currentRound += 1) {
            for (const currentMatch of matchesByRound.get(currentRound) ?? []) {
                const sideAFeederKey = matchKey(currentRound - 1, currentMatch.position * 2 - 1);
                const sideBFeederKey = matchKey(currentRound - 1, currentMatch.position * 2);
                const hasSideAPath = currentRound === 1
                    ? currentMatch.sideAId !== null
                    : hasEntrantByMatch.get(sideAFeederKey) ?? false;
                const hasSideBPath = currentRound === 1
                    ? currentMatch.sideBId !== null
                    : hasEntrantByMatch.get(sideBFeederKey) ?? false;

                if (currentRound > 1) {
                    const sideAId = advancingParticipantByMatch.get(sideAFeederKey) ?? null;
                    const sideBId = advancingParticipantByMatch.get(sideBFeederKey) ?? null;
                    if (sideAId !== currentMatch.sideAId || sideBId !== currentMatch.sideBId) {
                        await tx.match.update({
                            where: {
                                tournamentId_round_position: {
                                    tournamentId,
                                    round: currentRound,
                                    position: currentMatch.position,
                                },
                            },
                            data: {
                                sideAId,
                                sideBId,
                                sideAPts: null,
                                sideBPts: null,
                            },
                        });
                        currentMatch.sideAId = sideAId;
                        currentMatch.sideBId = sideBId;
                        currentMatch.sideAPts = null;
                        currentMatch.sideBPts = null;
                    }
                }

                const hasEntrant = hasSideAPath || hasSideBPath;
                let advancingParticipantId: number | null = null;

                if (
                    currentMatch.sideAId !== null &&
                    currentMatch.sideBId !== null &&
                    currentMatch.sideAPts !== null &&
                    currentMatch.sideBPts !== null &&
                    currentMatch.sideAPts !== currentMatch.sideBPts
                ) {
                    advancingParticipantId = currentMatch.sideAPts > currentMatch.sideBPts
                        ? currentMatch.sideAId
                        : currentMatch.sideBId;
                } else if (currentMatch.sideAId !== null && currentMatch.sideBId === null && !hasSideBPath) {
                    advancingParticipantId = currentMatch.sideAId;
                } else if (currentMatch.sideBId !== null && currentMatch.sideAId === null && !hasSideAPath) {
                    advancingParticipantId = currentMatch.sideBId;
                }

                const key = matchKey(currentRound, currentMatch.position);
                hasEntrantByMatch.set(key, hasEntrant);
                advancingParticipantByMatch.set(key, advancingParticipantId);
            }
        }

        return updatedMatch;
    });
}

export { getMatchesForUser, updateMatchScore };
