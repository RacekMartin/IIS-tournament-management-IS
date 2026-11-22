import { db } from "../../prisma/db.js";
import type { Prisma } from "../generated/prisma/client.js";
import { RequestState, TournamentState } from "../generated/prisma/client.js";

import type { TournamentUpdateInput } from "../validators/tournament.validator.js";
import { ConflictError, NotFoundError, ServerError } from "../errors/errors.js";

export interface TournamentCreateData {
    name: string;
    description: string | null;
    startAt: Date;
    isTeamTournament: boolean;
    maxParticipants: number;
    teamSize: number | null;
    autoApproveOn: boolean;
    creatorId: number;
}

async function create(data: TournamentCreateData) {
    return db.tournament.create({ data });
}

// On tournamentPage user and admin have different tournaments listed
// and can filter by different criteria
export interface TournamentListFilter {
    permissionRequestState: RequestState;
    // filtering is not mandatory
    search?: string | undefined;
    state?: TournamentState | undefined;
}

async function list(filter: TournamentListFilter) {
    // permissionRequestState is mandatory, the service decides which tournaments to show
    const where: Prisma.TournamentWhereInput = {
        permissionRequestState: filter.permissionRequestState,
    };

    if (filter.state) {
        where.state = filter.state;
    }

    if (filter.search) {
        where.name = { contains: filter.search, mode: "insensitive" };
    }

    return db.tournament.findMany({
        where,
        select: {
            id: true,
            name: true,
            startAt: true,
            state: true,
            isTeamTournament: true,
            maxParticipants: true,
            creator: { select: { id: true, firstName: true, lastName: true } },
            _count: {
                select: {
                    participants: { where: { joinRequestState: RequestState.APPROVED } },
                },
            },
        },
        orderBy: { startAt: "asc" },
    });
}

// After tournament is approved by admin, notification is sent to tournamentCreator.
// getById would be usable but fetches the whole table content including matches and 
// participants which are unnecessary for this purpose
async function getSummaryById(tournamentId: number) {
    return db.tournament.findUnique({
        where: { id: tournamentId },
        select: { id: true, name: true, creatorId: true, permissionRequestState: true, startAt: true },
    });
}

async function update(tournamentId: number, data: TournamentUpdateInput) {

    // this basically gets rid off possible undefined values that can be present inside the TournamentUpdateInput type
    // but cannot be present inside Prisma.TournamentUpdateInput type
    // if a value is undefined no attribute is added to updateData which stastisfies typescript checks for Prisma.TournamentUpdateInput
    const updateData = {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.startAt !== undefined && { startAt: data.startAt }),
        ...(data.maxParticipants !== undefined && {
            maxParticipants: data.maxParticipants,
        }),
        ...(data.teamSize !== undefined && { teamSize: data.teamSize }),
        ...(data.autoApproveOn !== undefined && { autoApproveOn: data.autoApproveOn }),
        ...(data.state !== undefined && { state: data.state }),
    } satisfies Prisma.TournamentUpdateInput;

    const tournament = await db.tournament.update({
        where: {
            id: tournamentId
        },
        data: updateData
    });

    return tournament;
}

async function updateApproval(tournamentId: number, permissionRequestState: RequestState) {
    return db.tournament.update({
        where: { id: tournamentId },
        data: { permissionRequestState: permissionRequestState },
    });
}

async function updateOrganizer(tournamentId: number, organizerId: number | null) {
    if (organizerId !== null) {
        const organizer = await db.user.findUnique({
            where: { id: organizerId },
            select: { id: true },
        });

        if (!organizer) {
            throw new NotFoundError("organizer user not found");
        }
    }

    return db.tournament.update({
        where: { id: tournamentId },
        data: { organizerId },
    });
}

async function getTournamentAccess(tournamentId: number, userId: number) {
    const [tournament, user] = await Promise.all([
        db.tournament.findUnique({
            where: { id: tournamentId },
            select: { creatorId: true, organizerId: true },
        }),
        db.user.findUnique({
            where: { id: userId },
            select: { isAdmin: true },
        }),
    ]);

    if (!tournament) {
        throw new NotFoundError("tournament not found");
    }

    return {
        isAdmin: user?.isAdmin ?? false,
        isCreator: tournament.creatorId === userId,
        isOrganizer: tournament.organizerId === userId,
    };
}

async function getTournamentOrganizerAndCreator(tournamentId: number) {
    return await db.tournament.findFirst({
        where: {
            id: tournamentId
        },
        select: {
            creatorId: true,
            organizerId: true
        }
    })
}

// get all tournament info alongside the participant and match info
// to provide data for the tournament view
async function getById(tournamentId: number) {
    let tournament = await db.tournament.findFirst({
        where: {
            id: tournamentId
        },
        include: {
            creator: true,
            matches: true,
            participants: {
                where: {
                    joinRequestState: RequestState.APPROVED
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true
                        }
                    },
                    team: {
                        select: {
                            id: true,
                            name: true,
                            logo: true,
                            leader: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true
                                }
                            },
                            _count: {
                                select: {
                                    members: true
                                }
                            }
                        }
                    }
                }
            },
        }
    });

    if (!tournament) {
        return undefined;
    }

    // some spread operator magic that basically deconstructs the tournament data
    // and then based on the tournament type includes/excludes different types of data
    // to the returned object
    const {
        isTeamTournament,
        teamSize,
        creator: tournamentCreator,
        matches,
        participants,
        ...tournamentData
    } = tournament;

    const common = {
        ...tournamentData,
        creator: {
            id: tournament.creatorId,
            firstName: tournamentCreator.firstName,
            lastName: tournamentCreator.lastName
        },
        matches
    };

    const participantInfo = participants.map((participant) => {
        if (isTeamTournament) {
            if (!participant.team) {
                throw new ServerError(
                    `Team tournament ${tournamentId} has a participant without a team`
                );
            }

            return {
                participantId: participant.participantId,
                teamId: participant.team.id,
                name: participant.team.name,
                logo: participant.team.logo,
                currentMemberCount: participant.team._count.members,
                teamLeaderId: participant.team.leader.id,
                teamLeaderFullName: `${participant.team.leader.firstName} ${participant.team.leader.lastName}`,
            };
        }

        if (!participant.user) {
            throw new ServerError(
                `Individual tournament ${tournamentId} has a participant without a user`
            );
        }

        return {
            participantId: participant.participantId,
            id: participant.user.id,
            fullName: `${participant.user.firstName} ${participant.user.lastName}`,
        };
    });

    return isTeamTournament
        ? { ...common, isTeamTournament: true, teamSize, participants: participantInfo }
        : { ...common, isTeamTournament: false, participants: participantInfo };
}

async function listUnapprovedParticipants(tournamentId: number) {
    const tournament = await db.tournament.findUnique({
        where: { id: tournamentId },
        select: {
            isTeamTournament: true,
            participants: {
                where: { joinRequestState: RequestState.UNHANDLED },
                include: {
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                        },
                    },
                    team: {
                        select: {
                            id: true,
                            name: true,
                            logo: true,
                            leader: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true,
                                },
                            },
                            _count: {
                                select: { members: true },
                            },
                        },
                    },
                },
            },
        },
    });

    if (!tournament) return undefined;

    return tournament.participants.map((participant) => {
        if (tournament.isTeamTournament) {
            if (!participant.team) {
                throw new ServerError(
                    `Team tournament ${tournamentId} has a participant without a team`,
                );
            }

            return {
                participantId: participant.participantId,
                teamId: participant.team.id,
                name: participant.team.name,
                logo: participant.team.logo,
                currentMemberCount: participant.team._count.members,
                teamLeaderId: participant.team.leader.id,
                teamLeaderFullName: `${participant.team.leader.firstName} ${participant.team.leader.lastName}`,
            };
        }

        if (!participant.user) {
            throw new ServerError(
                `Individual tournament ${tournamentId} has a participant without a user`,
            );
        }

        return {
            participantId: participant.participantId,
            id: participant.user.id,
            fullName: `${participant.user.firstName} ${participant.user.lastName}`,
        };
    });
}

// handles creation of a new participant record which essentialy is a join request in our system
// joinRequestState is UNHANDLED by default, but if auto approve is on, joinRequestState is set to APPROVED
async function createUserParticipantionRequest(tournamentId: number, userId: number, autoApproveOn: boolean) {
    const latest = await db.participant.aggregate({ // gets the latest participant record 
        where: { tournamentId },
        _max: { participantId: true },
    });

    return db.participant.create({
        data: {
            tournamentId,
            participantId: (latest._max.participantId ?? 0) + 1, // manual autoincrement
            userId,
            joinRequestState: autoApproveOn ? RequestState.APPROVED : RequestState.UNHANDLED
        },
    });
}

// Creates a team participant request, initially UNHANDLED unless auto-approval is enabled
async function createTeamParticipantionRequest(tournamentId: number, teamId: number, autoApproveOn: boolean) {
    const latest = await db.participant.aggregate({ // gets the latest participant record 
        where: { tournamentId },
        _max: { participantId: true },
    });

    return db.participant.create({
        data: {
            tournamentId,
            participantId: (latest._max.participantId ?? 0) + 1, // manual autoincrement
            teamId,
            joinRequestState: autoApproveOn ? RequestState.APPROVED : RequestState.UNHANDLED
        },
    });
}

type BracketProgress = {
    hasEntrant: boolean;
    advancingParticipantId: number | null;
};

function getBracketSeedOrder(bracketSize: number): number[] {
    let order = [1, 2];
    while (order.length < bracketSize) {
        const lastSeed = order.length * 2 + 1;
        order = order.flatMap((seed) => [seed, lastSeed - seed]);
    }
    return order;
}

async function generateBracket(tournamentId: number) {
    return db.$transaction(async (tx) => {
        const tournament = await tx.tournament.findUnique({
            where: { id: tournamentId },
            select: {
                participants: {
                    where: { joinRequestState: RequestState.APPROVED },
                    orderBy: { participantId: "asc" },
                    select: { participantId: true },
                },
            },
        });

        if (!tournament) {
            throw new NotFoundError("tournament not found");
        }

        const participantIds = tournament.participants.map(({ participantId }) => participantId);
        if (participantIds.length < 2) {
            throw new ConflictError("at least two approved participants are required to generate a bracket");
        }

        const bracketSize = 2 ** Math.ceil(Math.log2(participantIds.length));
        const seedOrder = getBracketSeedOrder(bracketSize);
        const firstRoundSlots = seedOrder.map((seed) => participantIds[seed - 1] ?? null);
        const roundCount = Math.log2(bracketSize);
        const matches: Prisma.MatchCreateManyInput[] = [];
        let previousRound: BracketProgress[] = [];

        for (let round = 1; round <= roundCount; round += 1) {
            const matchesInRound = bracketSize / 2 ** round;
            const currentRound: BracketProgress[] = [];

            for (let index = 0; index < matchesInRound; index += 1) {
                let sideAId: number | null = null;
                let sideBId: number | null = null;
                let hasEntrant = false;
                let advancingParticipantId: number | null = null;

                if (round === 1) {
                    sideAId = firstRoundSlots[index * 2] ?? null;
                    sideBId = firstRoundSlots[index * 2 + 1] ?? null;
                    const hasSideA = sideAId !== null;
                    const hasSideB = sideBId !== null;
                    hasEntrant = hasSideA || hasSideB;
                    if (hasSideA !== hasSideB) {
                        advancingParticipantId = sideAId ?? sideBId;
                    }
                } else {
                    const leftFeeder = previousRound[index * 2];
                    const rightFeeder = previousRound[index * 2 + 1];
                    sideAId = leftFeeder?.advancingParticipantId ?? null;
                    sideBId = rightFeeder?.advancingParticipantId ?? null;
                    const activeFeederCount =
                        Number(leftFeeder?.hasEntrant ?? false) +
                        Number(rightFeeder?.hasEntrant ?? false);
                    hasEntrant = activeFeederCount > 0;
                    if (activeFeederCount === 1) {
                        advancingParticipantId = leftFeeder?.hasEntrant
                            ? leftFeeder.advancingParticipantId
                            : rightFeeder?.advancingParticipantId ?? null;
                    }
                }

                matches.push({
                    tournamentId,
                    round,
                    position: index + 1,
                    sideAId,
                    sideBId,
                    startAt: null,
                    lengthMinutes: null,
                    sideAPts: null,
                    sideBPts: null,
                    note: null,
                });
                currentRound.push({ hasEntrant, advancingParticipantId });
            }

            previousRound = currentRound;
        }

        await tx.match.deleteMany({ where: { tournamentId } });
        await tx.match.createMany({ data: matches });
        return tx.match.findMany({
            where: { tournamentId },
            orderBy: [{ round: "asc" }, { position: "asc" }],
        });
    });
}

// Counts only participants whose join requests have been approved
async function getTournamentJoinInfo(tournamentId: number) {
    const tournament = await db.tournament.findFirst({
        where: {
            id: tournamentId
        },
        select: {
            maxParticipants: true,
            isTeamTournament: true,
            state: true,
            autoApproveOn: true,
            teamSize: true,
            permissionRequestState: true,
            _count: {
                select: {
                    participants: {
                        where: { joinRequestState: RequestState.APPROVED }
                    }
                }
            }
        }
    });

    return tournament;
}

async function getTournamentType(tournamentId: number) {
    return await db.tournament.findFirst({
        where: {
            id: tournamentId
        },
        select: {
            isTeamTournament: true
        }
    });
}

async function getTournamentName(tournamentId: number) {
    return await db.tournament.findFirst({
        where: {
            id: tournamentId
        },
        select: {
            name: true
        }
    });
}

async function getTournamentOrganizerId(tournamentId: number) {
    const organizerId = await db.tournament.findFirst({
        where: {
            id: tournamentId
        },
        select: {
            organizerId: true
        }
    });

    return organizerId;
}

export {
    create,
    update,
    updateApproval,
    updateOrganizer,
    list,
    getById,
    listUnapprovedParticipants,
    getSummaryById,
    getTournamentJoinInfo,
    createUserParticipantionRequest,
    createTeamParticipantionRequest,
    getTournamentAccess,
    generateBracket,
    getTournamentOrganizerId,
    getTournamentType,
    getTournamentName,
    getTournamentOrganizerAndCreator,
};