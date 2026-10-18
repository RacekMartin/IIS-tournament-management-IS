import "dotenv/config";
import bcrypt from "bcrypt";
import { createHash } from "node:crypto";
import { MessageType, TournamentState } from "../src/generated/prisma/enums.js";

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

  await Promise.all(
    tokenFixtures.map(({ userId, token }) => {
      const hash = createHash("sha256").update(token).digest("hex");
      return db.refreshToken.upsert({
        where: { hash },
        update: {},
        create: { userId, hash, expiresAt },
      });
    }),
  );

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

  for (const fixture of messageFixtures) {
    const existing = await db.inboxMessage.findFirst({
      where: fixture,
    });

    if (!existing) {
      await db.inboxMessage.create({ data: fixture });
    }
  }

  const teamFixtures = [
    { name: "Northern Lights", description: "A friendly team from the north.", creatorId: admin.id, leaderId: sam.id },
    { name: "Copper Foxes", description: "Fast, strategic, and welcoming.", creatorId: sam.id, leaderId: jamie.id },
    { name: "Blue Comets", description: "A competitive community team.", creatorId: admin.id, leaderId: taylor.id },
  ];
  const teams = await Promise.all(
    teamFixtures.map((fixture) =>
      db.team.upsert({
        where: { name: fixture.name },
        update: {},
        create: { ...fixture, membersLimit: 5 },
      }),
    ),
  );
  const [northernLights, copperFoxes, blueComets] = teams;

  if (!northernLights || !copperFoxes || !blueComets) {
    throw new Error("Failed to create the seed teams");
  }

  const membershipFixtures = [
    { userId: sam.id, teamId: northernLights.id, permittedToJoin: true },
    { userId: jamie.id, teamId: northernLights.id, permittedToJoin: true },
    { userId: taylor.id, teamId: northernLights.id, permittedToJoin: true },
    { userId: jamie.id, teamId: copperFoxes.id, permittedToJoin: true },
    { userId: taylor.id, teamId: copperFoxes.id, permittedToJoin: true },
    { userId: casey.id, teamId: copperFoxes.id, permittedToJoin: false },
    { userId: taylor.id, teamId: blueComets.id, permittedToJoin: true },
    { userId: casey.id, teamId: blueComets.id, permittedToJoin: true },
    { userId: admin.id, teamId: blueComets.id, permittedToJoin: true },
  ];

  await Promise.all(
    membershipFixtures.map(({ userId, teamId, permittedToJoin }) =>
      db.teamMember.upsert({
        where: { userId_teamId: { userId, teamId } },
        update: { permittedToJoin },
        create: { userId, teamId, permittedToJoin },
      }),
    ),
  );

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
      permitted: true,
      state: TournamentState.IN_PROGRESS,
      creatorId: admin.id,
    },
    {
      name: "Seed Individual Cup",
      description: "Sample individual tournament accepting registrations.",
      startAt: tournamentStart(21),
      isTeamTournament: false,
      maxParticipants: 16,
      teamSize: null,
      permitted: false,
      state: TournamentState.CREATED,
      creatorId: sam.id,
    },
    {
      name: "Seed Team Open",
      description: "Sample team tournament in progress.",
      startAt: tournamentStart(14),
      isTeamTournament: true,
      maxParticipants: 8,
      teamSize: 3,
      permitted: true,
      state: TournamentState.IN_PROGRESS,
      creatorId: admin.id,
    },
    {
      name: "Seed Team Cup",
      description: "Sample completed team tournament.",
      startAt: tournamentStart(-14),
      isTeamTournament: true,
      maxParticipants: 8,
      teamSize: 3,
      permitted: true,
      state: TournamentState.ENDED,
      creatorId: jamie.id,
    },
  ];
  const tournaments = await Promise.all(
    tournamentFixtures.map((fixture) =>
      db.tournament.upsert({
        where: { name: fixture.name },
        update: {},
        create: fixture,
      }),
    ),
  );
  const [individualOpen, individualCup, teamOpen, teamCup] = tournaments;

  if (!individualOpen || !individualCup || !teamOpen || !teamCup) {
    throw new Error("Failed to create the seed tournaments");
  }

  const participantFixtures = [
    ...[sam, jamie, taylor, casey].map((user, index) => ({
      tournamentId: individualOpen.id,
      participantId: index + 1,
      userId: user.id,
      canParticipate: true,
      finalStanding: null,
    })),
    ...[admin, sam, jamie, taylor].map((user, index) => ({
      tournamentId: individualCup.id,
      participantId: index + 1,
      userId: user.id,
      canParticipate: index < 2,
      finalStanding: null,
    })),
    ...[northernLights, copperFoxes, blueComets].map((team, index) => ({
      tournamentId: teamOpen.id,
      participantId: index + 1,
      teamId: team.id,
      canParticipate: true,
      finalStanding: null,
    })),
    ...[northernLights, copperFoxes, blueComets].map((team, index) => ({
      tournamentId: teamCup.id,
      participantId: index + 1,
      teamId: team.id,
      canParticipate: true,
      finalStanding: index + 1,
    })),
  ];

  for (const fixture of participantFixtures) {
    const { tournamentId, participantId, ...participant } = fixture;
    await db.participant.upsert({
      where: { tournamentId_participantId: { tournamentId, participantId } },
      update: participant,
      create: { tournamentId, participantId, ...participant },
    });
  }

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

  await Promise.all(
    matchFixtures.map((fixture) =>
      db.match.upsert({
        where: {
          tournamentId_round_position: {
            tournamentId: fixture.tournamentId,
            round: fixture.round,
            position: fixture.position,
          },
        },
        update: {},
        create: fixture,
      }),
    ),
  );

  console.info("Seed data created. Development account password: dev-password-123");
};

try {
  await seed();
} finally {
  await db.$disconnect();
}
