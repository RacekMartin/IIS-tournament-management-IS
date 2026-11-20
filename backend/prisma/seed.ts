import "dotenv/config";
import bcrypt from "bcrypt";
import { createHash } from "node:crypto";
import { MessageType, RequestState, TournamentState } from "../src/generated/prisma/enums.js";

if (process.env.NODE_ENV !== "dev") {
  throw new Error('Database seeding is restricted to NODE_ENV="dev"');
}

const { db } = await import("./db.js");

const passwordHash = await bcrypt.hash("dev-password-123", 12);

const userFixtures = [
  { firstName: "Alex", lastName: "Morgan", email: "alex.morgan@example.test", isAdmin: true },
  { firstName: "Sam", lastName: "Rivera", email: "sam.rivera@example.test", isAdmin: false },
  { firstName: "Jamie", lastName: "Chen", email: "jamie.chen@example.test", isAdmin: false },
  { firstName: "Taylor", lastName: "Singh", email: "taylor.singh@example.test", isAdmin: false },
  { firstName: "Casey", lastName: "Novak", email: "casey.novak@example.test", isAdmin: false },
];

const seed = async () => {
  console.info("[seed] Creating users...");
  const users = await Promise.all(
    userFixtures.map((fixture) =>
      db.user.upsert({
        where: { email: fixture.email },
        update: {},
        create: { ...fixture, passwordHash },
      }),
    ),
  );
  const [admin, sam, jamie, taylor, casey] = users;

  if (!admin || !sam || !jamie || !taylor || !casey) {
    throw new Error("Failed to create the seed users");
  }

  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setDate(expiresAt.getDate() + 30);
  const tokenFixtures = [
    { userId: admin.id, token: "seed-refresh-admin" },
    { userId: sam.id, token: "seed-refresh-sam" },
    { userId: jamie.id, token: "seed-refresh-jamie" },
    { userId: taylor.id, token: "seed-refresh-taylor" },
    { userId: casey.id, token: "seed-refresh-casey" },
  ];

  console.info("[seed] Creating refresh tokens...");
  await db.refreshToken.createMany({
    data: tokenFixtures.map(({ userId, token }) => ({
      userId,
      hash: createHash("sha256").update(token).digest("hex"),
      expiresAt,
    })),
    skipDuplicates: true,
  });

  const messageFixtures = [
    { receiverId: sam.id, type: MessageType.ACCEPTED_TO_TEAM, content: "Seed: Welcome to the Northern Lights team." },
    { receiverId: sam.id, type: MessageType.UPCOMING_MATCH, content: "Seed: Your individual tournament match is coming up." },
    { receiverId: jamie.id, type: MessageType.TEAM_ACCEPTED_TO_TOURNAMENT, content: "Seed: Your team entered the Spring Team Open." },
    { receiverId: jamie.id, type: MessageType.TOURNAMENT_APPROVED, content: "Seed: The Spring Team Open has been approved." },
    { receiverId: taylor.id, type: MessageType.REGISTRATION_PENDING, content: "Seed: Your tournament registration is pending." },
    { receiverId: taylor.id, type: MessageType.MATCH_STARTED, content: "Seed: Your match has started." },
    { receiverId: casey.id, type: MessageType.TOURNAMENT_CREATED, content: "Seed: A new tournament is available." },
    { receiverId: admin.id, type: MessageType.TOURNAMENT_PENDING_APPROVAL, content: "Seed: A tournament is awaiting approval." },
  ];

  console.info("[seed] Creating inbox messages...");
  const existingMessages = await db.inboxMessage.findMany({
    where: {
      OR: messageFixtures.map(({ receiverId, type, content }) => ({
        receiverId,
        type,
        content,
      })),
    },
    select: { receiverId: true, type: true, content: true },
  });
  const existingMessageKeys = new Set(
    existingMessages.map(({ receiverId, type, content }) =>
      JSON.stringify([receiverId, type, content]),
    ),
  );
  const newMessages = messageFixtures.filter(
    ({ receiverId, type, content }) =>
      !existingMessageKeys.has(JSON.stringify([receiverId, type, content])),
  );
  if (newMessages.length > 0) {
    await db.inboxMessage.createMany({ data: newMessages });
  }

  const tournamentStart = (daysFromNow: number) => {
    const start = new Date();
    start.setDate(start.getDate() + daysFromNow);
    start.setHours(18, 0, 0, 0);
    return start;
  };
  const tournamentFixtures = [
    {
      name: "Seed Individual Open",
      description: "Sample individual tournament in progress.",
      startAt: tournamentStart(7),
      isTeamTournament: false,
      maxParticipants: 8,
      teamSize: null,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.IN_PROGRESS,
      autoApproveOn: false,
      creatorId: admin.id,
    },
    {
      name: "Seed Individual Cup",
      description: "Sample individual tournament accepting registrations.",
      startAt: tournamentStart(21),
      isTeamTournament: false,
      maxParticipants: 16,
      teamSize: null,
      permissionRequestState: RequestState.UNHANDLED,
      state: TournamentState.CREATED,
      autoApproveOn: true,
      creatorId: sam.id,
    },
    {
      name: "Seed Team Open",
      description: "Sample team tournament in progress.",
      startAt: tournamentStart(14),
      isTeamTournament: true,
      maxParticipants: 8,
      teamSize: 3,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.IN_PROGRESS,
      autoApproveOn: false,
      creatorId: admin.id,
    },
    {
      name: "Seed Team Cup",
      description: "Sample completed team tournament.",
      startAt: tournamentStart(-14),
      isTeamTournament: true,
      maxParticipants: 8,
      teamSize: 3,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.ENDED,
      autoApproveOn: false,
      creatorId: jamie.id,
    },
    {
      name: "Seed Team Qualifier",
      description: "Sample team tournament accepting new teams.",
      startAt: tournamentStart(30),
      isTeamTournament: true,
      maxParticipants: 8,
      teamSize: 3,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.CREATED,
      autoApproveOn: false,
      creatorId: admin.id,
    },
  ];
  console.info("[seed] Creating tournaments...");
  const tournaments = await Promise.all(
    tournamentFixtures.map((fixture) =>
      db.tournament.upsert({
        where: { name: fixture.name },
        update: { autoApproveOn: fixture.autoApproveOn },
        create: fixture,
      }),
    ),
  );
  const [individualOpen, individualCup, teamOpen, teamCup, teamQualifier] = tournaments;

  if (!individualOpen || !individualCup || !teamOpen || !teamCup || !teamQualifier) {
    throw new Error("Failed to create the seed tournaments");
  }

    const teamFixtures = [
    { name: "Northern Lights", description: "A friendly team from the north.", tournamentId: teamOpen.id, creatorId: sam.id, leaderId: sam.id },
    { name: "Copper Foxes", description: "Fast, strategic, and welcoming.", tournamentId: teamOpen.id, creatorId: taylor.id, leaderId: taylor.id },
    { name: "Blue Comets", description: "A competitive community team.", tournamentId: teamOpen.id, creatorId: admin.id, leaderId: admin.id },
    { name: "Northern Lights", description: "A friendly team from the north.", tournamentId: teamCup.id, creatorId: sam.id, leaderId: sam.id },
    { name: "Copper Foxes", description: "Fast, strategic, and welcoming.", tournamentId: teamCup.id, creatorId: taylor.id, leaderId: taylor.id },
    { name: "Blue Comets", description: "A competitive community team.", tournamentId: teamCup.id, creatorId: admin.id, leaderId: admin.id },
  ];
  console.info("[seed] Creating teams...");
  const teams = await Promise.all(
    teamFixtures.map((fixture) =>
      db.team.upsert({
        where: { tournamentId_name: { tournamentId: fixture.tournamentId, name: fixture.name } },
        update: {},
        create: { ...fixture, membersLimit: 3 },
      }),
    ),
  );
  const [openLights, openFoxes, openComets, cupLights, cupFoxes, cupComets] = teams;

  if (!openLights || !openFoxes || !openComets || !cupLights || !cupFoxes || !cupComets) {
    throw new Error("Failed to create the seed teams");
  }

  const membershipFixtures = [
    { userId: sam.id, teamId: openLights.id, joinRequestState: RequestState.APPROVED },
    { userId: jamie.id, teamId: openLights.id, joinRequestState: RequestState.APPROVED },
    { userId: taylor.id, teamId: openFoxes.id, joinRequestState: RequestState.APPROVED },
    { userId: casey.id, teamId: openFoxes.id, joinRequestState: RequestState.APPROVED },
    { userId: admin.id, teamId: openComets.id, joinRequestState: RequestState.APPROVED },
    { userId: sam.id, teamId: cupLights.id, joinRequestState: RequestState.APPROVED },
    { userId: jamie.id, teamId: cupLights.id, joinRequestState: RequestState.APPROVED },
    { userId: taylor.id, teamId: cupFoxes.id, joinRequestState: RequestState.APPROVED },
    { userId: casey.id, teamId: cupFoxes.id, joinRequestState: RequestState.APPROVED },
    { userId: admin.id, teamId: cupComets.id, joinRequestState: RequestState.APPROVED },
  ];

  console.info("[seed] Creating team memberships...");
  await db.teamMember.createMany({
    data: membershipFixtures,
    skipDuplicates: true,
  });

  const participantFixtures = [
    ...[sam, jamie, taylor, casey].map((user, index) => ({
      tournamentId: individualOpen.id,
      participantId: index + 1,
      userId: user.id,
      joinRequestState: RequestState.APPROVED,
      finalStanding: null,
    })),
    ...[admin, sam, jamie, taylor].map((user, index) => ({
      tournamentId: individualCup.id,
      participantId: index + 1,
      userId: user.id,
      joinRequestState: index < 2 ? RequestState.APPROVED : RequestState.UNHANDLED,
      finalStanding: null,
    })),
    ...[openLights, openFoxes, openComets].map((team, index) => ({
      tournamentId: teamOpen.id,
      participantId: index + 1,
      teamId: team.id,
      joinRequestState: RequestState.APPROVED,
      finalStanding: null,
    })),
    ...[cupLights, cupFoxes, cupComets].map((team, index) => ({
      tournamentId: teamCup.id,
      participantId: index + 1,
      teamId: team.id,
      joinRequestState: RequestState.APPROVED,
      finalStanding: index + 1,
    })),
  ];

  console.info("[seed] Creating participants...");
  await db.participant.createMany({
    data: participantFixtures,
    skipDuplicates: true,
  });

  const matchFixtures = [
    { tournamentId: individualOpen.id, round: 1, position: 1, sideAId: 1, sideBId: 2, startAt: tournamentStart(7), lengthMinutes: 45, sideAPts: null, sideBPts: null, note: "Seed: opening match" },
    { tournamentId: individualOpen.id, round: 1, position: 2, sideAId: 3, sideBId: 4, startAt: tournamentStart(7), lengthMinutes: 45, sideAPts: null, sideBPts: null, note: "Seed: opening match" },
    { tournamentId: individualCup.id, round: 1, position: 1, sideAId: 1, sideBId: 2, startAt: tournamentStart(21), lengthMinutes: null, sideAPts: null, sideBPts: null, note: "Seed: registration match" },
    { tournamentId: teamOpen.id, round: 1, position: 1, sideAId: 1, sideBId: 2, startAt: tournamentStart(14), lengthMinutes: 60, sideAPts: null, sideBPts: null, note: "Seed: team opener" },
    { tournamentId: teamOpen.id, round: 1, position: 2, sideAId: 2, sideBId: 3, startAt: tournamentStart(15), lengthMinutes: 60, sideAPts: null, sideBPts: null, note: "Seed: team round one" },
    { tournamentId: teamCup.id, round: 1, position: 1, sideAId: 1, sideBId: 2, startAt: tournamentStart(-14), lengthMinutes: 60, sideAPts: 3, sideBPts: 1, note: "Seed: completed semifinal" },
    { tournamentId: teamCup.id, round: 1, position: 2, sideAId: 2, sideBId: 3, startAt: tournamentStart(-13), lengthMinutes: 60, sideAPts: 2, sideBPts: 0, note: "Seed: completed semifinal" },
    { tournamentId: teamCup.id, round: 2, position: 1, sideAId: 1, sideBId: 2, startAt: tournamentStart(-12), lengthMinutes: 60, sideAPts: 2, sideBPts: 1, note: "Seed: completed final" },
  ];

  console.info("[seed] Creating matches...");
  await db.match.createMany({
    data: matchFixtures,
    skipDuplicates: true,
  });

  console.info("[seed] Complete. Development account password: dev-password-123");
};

try {
  await seed();
} catch (error) {
  console.error("[seed] Failed while creating seed data:", error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
