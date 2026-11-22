import "dotenv/config";
import bcrypt from "bcrypt";
import { MessageType, RequestState, TournamentState } from "../src/generated/prisma/enums.js";

if (process.env.NODE_ENV !== "dev") {
  throw new Error('Database seeding is restricted to NODE_ENV="dev"');
}

const { db } = await import("./db.js");

// Every demo account uses this password
const DEMO_PASSWORD = "dev-password-123";
const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

// All dates are relative to "now", so the data always looks fresh.
// Run the seed right before recording the video - matches planned for "tomorrow"
// are shown as upcoming only until that time passes.
const at = (daysFromNow: number, hour: number, minute = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, minute, 0, 0);
  return date;
};
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000);

// Small helpers so the fixtures below stay short and readable
const userEntry = (
  tournamentId: number,
  participantId: number,
  userId: number,
  joinRequestState: RequestState = RequestState.APPROVED,
  finalStanding: number | null = null,
) => ({ tournamentId, participantId, userId, joinRequestState, finalStanding });

const teamEntry = (
  tournamentId: number,
  participantId: number,
  teamId: number,
  joinRequestState: RequestState = RequestState.APPROVED,
) => ({ tournamentId, participantId, teamId, joinRequestState, finalStanding: null });

const member = (userId: number, teamId: number, joinRequestState: RequestState = RequestState.APPROVED) => ({
  userId,
  teamId,
  joinRequestState,
});

// Result is null/null for a match that has not been played yet
const makeMatch = (
  tournamentId: number,
  round: number,
  position: number,
  sideAId: number | null,
  sideBId: number | null,
  startAt: Date | null,
  sideAPts: number | null,
  sideBPts: number | null,
  note: string | null = null,
) => ({
  tournamentId,
  round,
  position,
  sideAId,
  sideBId,
  startAt,
  lengthMinutes: startAt ? 45 : null,
  sideAPts,
  sideBPts,
  note,
});

const seed = async () => {
  // The seed is meant to be run on a development database - it starts from an empty state
  console.info("[seed] Cleaning the database...");
  await db.inboxMessage.deleteMany();
  await db.match.deleteMany();
  await db.participant.deleteMany();
  await db.teamMember.deleteMany();
  await db.team.deleteMany();
  await db.tournament.deleteMany();
  await db.refreshToken.deleteMany();
  await db.user.deleteMany();

  // ------------------------------------------------------------------ USERS
  console.info("[seed] Creating users...");
  const createUser = (firstName: string, lastName: string, email: string, isAdmin = false) =>
    db.user.create({ data: { firstName, lastName, email, passwordHash, isAdmin } });

  const admin = await createUser("Admin", "Demo", "admin@example.test", true);
  const petra = await createUser("Petra", "Nováková", "petra.novakova@example.test");
  const tomas = await createUser("Tomáš", "Kováč", "tomas.kovac@example.test");
  const lucia = await createUser("Lucia", "Horváthová", "lucia.horvathova@example.test");
  const jakub = await createUser("Jakub", "Dvořák", "jakub.dvorak@example.test");
  const eva = await createUser("Eva", "Malá", "eva.mala@example.test");
  const ondrej = await createUser("Ondrej", "Svoboda", "ondrej.svoboda@example.test");
  const katka = await createUser("Katka", "Procházková", "katka.prochazkova@example.test");
  const filip = await createUser("Filip", "Černý", "filip.cerny@example.test");
  const marek = await createUser("Marek", "Šebesta", "marek.sebesta@example.test");
  // Zuzana is not in any team or tournament - use her to show registration, joining and team creation live
  const zuzana = await createUser("Zuzana", "Blahová", "zuzana.blahova@example.test");

  // ------------------------------------------------------------- TOURNAMENTS
  console.info("[seed] Creating tournaments...");

  // 1) ENDED individual tournament, full bracket with results
  const chess = await db.tournament.create({
    data: {
      name: "Chess Finals",
      description: "Single-elimination chess tournament in the student club. Best of three games, 15 minutes per player.",
      startAt: at(-21, 17),
      isTeamTournament: false,
      maxParticipants: 8,
      teamSize: null,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.ENDED,
      autoApproveOn: false,
      creatorId: petra.id,
    },
  });

  // 2) IN_PROGRESS individual tournament, some matches played, some upcoming
  const darts = await db.tournament.create({
    data: {
      name: "Darts Night",
      description: "501 darts, double out. Winner takes the club trophy.",
      startAt: at(-2, 18),
      isTeamTournament: false,
      maxParticipants: 8,
      teamSize: null,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.IN_PROGRESS,
      autoApproveOn: false,
      creatorId: lucia.id,
    },
  });

  // 3) IN_PROGRESS team tournament
  const quiz = await db.tournament.create({
    data: {
      name: "Pub Quiz",
      description: "Teams of up to 3 people, general knowledge questions. The better team advances.",
      startAt: at(-1, 18),
      isTeamTournament: true,
      maxParticipants: 8,
      teamSize: 3,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.IN_PROGRESS,
      autoApproveOn: false,
      creatorId: petra.id,
    },
  });

  // 4) CREATED individual tournament - registration is open, two requests wait for approval
  const bench = await db.tournament.create({
    data: {
      name: "Bench at FIT",
      description: "Bench press competition. Bring your own towel, the club provides the rest.",
      startAt: at(10, 17),
      isTeamTournament: false,
      maxParticipants: 16,
      teamSize: null,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.CREATED,
      autoApproveOn: false,
      creatorId: petra.id,
      organizerId: tomas.id,
    },
  });

  // 5) CREATED team tournament - one team is full, one has a pending join request, one waits for approval
  const spring = await db.tournament.create({
    data: {
      name: "Spring Team Open",
      description: "Team tournament for everyone. Teams have up to 3 members.",
      startAt: at(14, 16),
      isTeamTournament: true,
      maxParticipants: 6,
      teamSize: 3,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.CREATED,
      autoApproveOn: false,
      creatorId: petra.id,
    },
  });

  // 6) CREATED individual tournament with automatic approval of participants
  const mario = await db.tournament.create({
    data: {
      name: "Mario Kart Cup",
      description: "Grand prix on the club console. Everyone who signs up is accepted automatically.",
      startAt: at(30, 18),
      isTeamTournament: false,
      maxParticipants: 8,
      teamSize: null,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.CREATED,
      autoApproveOn: true,
      creatorId: tomas.id,
      organizerId: katka.id,
    },
  });

  // 7) CANCELLED tournament
  const foosball = await db.tournament.create({
    data: {
      name: "Foosball Cup",
      description: "Cancelled because the table is being repaired.",
      startAt: at(-7, 18),
      isTeamTournament: false,
      maxParticipants: 8,
      teamSize: null,
      permissionRequestState: RequestState.APPROVED,
      state: TournamentState.CANCELLED,
      autoApproveOn: false,
      creatorId: petra.id,
    },
  });

  // 8) + 9) Tournaments waiting for the approval of the admin
  await db.tournament.create({
    data: {
      name: "Beer Pong League",
      description: "Friendly beer pong evening. Non-alcoholic option is available.",
      startAt: at(20, 19),
      isTeamTournament: false,
      maxParticipants: 8,
      teamSize: null,
      permissionRequestState: RequestState.UNHANDLED,
      state: TournamentState.CREATED,
      autoApproveOn: false,
      creatorId: tomas.id,
    },
  });
  await db.tournament.create({
    data: {
      name: "Table Tennis Open",
      description: "Doubles table tennis tournament.",
      startAt: at(25, 17),
      isTeamTournament: true,
      maxParticipants: 8,
      teamSize: 2,
      permissionRequestState: RequestState.UNHANDLED,
      state: TournamentState.CREATED,
      autoApproveOn: false,
      creatorId: eva.id,
    },
  });

  // ------------------------------------------------------------------- TEAMS
  console.info("[seed] Creating teams...");
  const createTeam = (name: string, description: string, tournamentId: number, leaderId: number, membersLimit: number) =>
    db.team.create({
      data: { name, description, tournamentId, creatorId: leaderId, leaderId, membersLimit },
    });

  // Pub Quiz (4 teams)
  const quizMasters = await createTeam("Quiz Masters", "We know a little bit about everything.", quiz.id, tomas.id, 3);
  const brainStorm = await createTeam("Brain Storm", "Fast answers, bold guesses.", quiz.id, eva.id, 3);
  const knowItAlls = await createTeam("Know-It-Alls", "Two people, zero doubts.", quiz.id, ondrej.id, 3);
  const triviaTitans = await createTeam("Trivia Titans", "Here for the snacks and the glory.", quiz.id, marek.id, 3);

  // Spring Team Open (3 teams)
  const northernLights = await createTeam("Northern Lights", "A friendly team from the north.", spring.id, lucia.id, 3);
  const copperFoxes = await createTeam("Copper Foxes", "Fast, strategic, and welcoming.", spring.id, eva.id, 3);
  const blueComets = await createTeam("Blue Comets", "A competitive community team.", spring.id, tomas.id, 3);

  console.info("[seed] Creating team memberships...");
  await db.teamMember.createMany({
    data: [
      // Pub Quiz
      member(tomas.id, quizMasters.id),
      member(lucia.id, quizMasters.id),
      member(jakub.id, quizMasters.id),
      member(eva.id, brainStorm.id),
      member(katka.id, brainStorm.id),
      member(filip.id, brainStorm.id),
      member(ondrej.id, knowItAlls.id),
      member(petra.id, knowItAlls.id),
      member(marek.id, triviaTitans.id),
      // Spring Team Open - Northern Lights is full (3/3)
      member(lucia.id, northernLights.id),
      member(jakub.id, northernLights.id),
      member(ondrej.id, northernLights.id),
      // Copper Foxes has a free place and one pending join request from Filip
      member(eva.id, copperFoxes.id),
      member(katka.id, copperFoxes.id),
      member(filip.id, copperFoxes.id, RequestState.UNHANDLED),
      // Blue Comets - only the leader so far
      member(tomas.id, blueComets.id),
    ],
  });

  // ------------------------------------------------------------ PARTICIPANTS
  // participantId is numbered from 1 inside every tournament (this is what the matches refer to)
  console.info("[seed] Creating participants...");
  await db.participant.createMany({
    data: [
      // Chess Finals: 1 Tomáš, 2 Jakub, 3 Lucia, 4 Ondrej, 5 Eva, 6 Katka, 7 Filip, 8 Petra
      userEntry(chess.id, 1, tomas.id, RequestState.APPROVED, 2),
      userEntry(chess.id, 2, jakub.id, RequestState.APPROVED, 3),
      userEntry(chess.id, 3, lucia.id, RequestState.APPROVED, 1),
      userEntry(chess.id, 4, ondrej.id, RequestState.APPROVED, 5),
      userEntry(chess.id, 5, eva.id, RequestState.APPROVED, 3),
      userEntry(chess.id, 6, katka.id, RequestState.APPROVED, 5),
      userEntry(chess.id, 7, filip.id, RequestState.APPROVED, 5),
      userEntry(chess.id, 8, petra.id, RequestState.APPROVED, 5),

      // Darts Night: 1 Jakub, 2 Lucia, 3 Ondrej, 4 Eva, 5 Katka, 6 Filip, 7 Petra, 8 Tomáš
      userEntry(darts.id, 1, jakub.id),
      userEntry(darts.id, 2, lucia.id),
      userEntry(darts.id, 3, ondrej.id),
      userEntry(darts.id, 4, eva.id),
      userEntry(darts.id, 5, katka.id),
      userEntry(darts.id, 6, filip.id),
      userEntry(darts.id, 7, petra.id),
      userEntry(darts.id, 8, tomas.id),

      // Pub Quiz: 1 Quiz Masters, 2 Brain Storm, 3 Know-It-Alls, 4 Trivia Titans
      teamEntry(quiz.id, 1, quizMasters.id),
      teamEntry(quiz.id, 2, brainStorm.id),
      teamEntry(quiz.id, 3, knowItAlls.id),
      teamEntry(quiz.id, 4, triviaTitans.id),

      // Bench at FIT: five approved players and two requests waiting for the organizer
      userEntry(bench.id, 1, tomas.id),
      userEntry(bench.id, 2, jakub.id),
      userEntry(bench.id, 3, lucia.id),
      userEntry(bench.id, 4, eva.id),
      userEntry(bench.id, 5, ondrej.id),
      userEntry(bench.id, 6, katka.id, RequestState.UNHANDLED),
      userEntry(bench.id, 7, filip.id, RequestState.UNHANDLED),

      // Spring Team Open: two approved teams, Blue Comets wait for approval
      teamEntry(spring.id, 1, northernLights.id),
      teamEntry(spring.id, 2, copperFoxes.id),
      teamEntry(spring.id, 3, blueComets.id, RequestState.UNHANDLED),

      // Mario Kart Cup
      userEntry(mario.id, 1, filip.id),
      userEntry(mario.id, 2, katka.id),
      userEntry(mario.id, 3, marek.id),

      // Foosball Cup
      userEntry(foosball.id, 1, tomas.id),
      userEntry(foosball.id, 2, eva.id),
      userEntry(foosball.id, 3, jakub.id),
      userEntry(foosball.id, 4, ondrej.id),
    ],
  });

  // ----------------------------------------------------------------- MATCHES
  // The bracket of 8 has the first round 1v8, 4v5, 2v7, 3v6 (the same order the app generates)
  console.info("[seed] Creating matches...");
  await db.match.createMany({
    data: [
      // Chess Finals (everything played)
      makeMatch(chess.id, 1, 1, 1, 8, at(-21, 17), 2, 0, "Tomáš vs Petra"),
      makeMatch(chess.id, 1, 2, 4, 5, at(-21, 18), 1, 2),
      makeMatch(chess.id, 1, 3, 2, 7, at(-21, 19), 2, 0),
      makeMatch(chess.id, 1, 4, 3, 6, at(-21, 20), 2, 1),
      makeMatch(chess.id, 2, 1, 1, 5, at(-20, 18), 2, 1, "Semifinal"),
      makeMatch(chess.id, 2, 2, 2, 3, at(-20, 19), 0, 2, "Semifinal"),
      makeMatch(chess.id, 3, 1, 1, 3, at(-19, 18), 1, 2, "Final"),

      // Darts Night (first round and one semifinal played, one semifinal upcoming)
      makeMatch(darts.id, 1, 1, 1, 8, at(-2, 18), 3, 1),
      makeMatch(darts.id, 1, 2, 4, 5, at(-2, 19), 3, 2),
      makeMatch(darts.id, 1, 3, 2, 7, at(-2, 20), 1, 3),
      makeMatch(darts.id, 1, 4, 3, 6, at(-2, 21), 3, 0),
      makeMatch(darts.id, 2, 1, 1, 4, at(-1, 19), 3, 2, "Semifinal"),
      makeMatch(darts.id, 2, 2, 7, 3, at(1, 19), null, null, "Semifinal"),
      makeMatch(darts.id, 3, 1, 1, null, null, null, null, "Final"),

      // Pub Quiz (the bracket of 4 is 1v4, 2v3)
      makeMatch(quiz.id, 1, 1, 1, 4, at(-1, 18), 5, 3, "Semifinal"),
      makeMatch(quiz.id, 1, 2, 2, 3, at(1, 18), null, null, "Semifinal"),
      makeMatch(quiz.id, 2, 1, 1, null, null, null, null, "Final"),
    ],
  });

  // ------------------------------------------------------------------- INBOX
  console.info("[seed] Creating inbox messages...");
  const message = (receiverId: number, type: MessageType, content: string, hours: number, seen: boolean) => ({
    receiverId,
    type,
    content,
    seen,
    createdAt: hoursAgo(hours),
  });

  await db.inboxMessage.createMany({
    data: [
      message(admin.id, MessageType.TOURNAMENT_PENDING_APPROVAL, "Tournament Beer Pong League is waiting for your approval.", 3, false),
      message(admin.id, MessageType.TOURNAMENT_PENDING_APPROVAL, "Tournament Table Tennis Open is waiting for your approval.", 2, false),
      message(petra.id, MessageType.TOURNAMENT_APPROVED, "Your tournament Spring Team Open has been approved.", 48, true),
      message(tomas.id, MessageType.TOURNAMENT_APPROVED, "Your tournament Mario Kart Cup has been approved.", 72, true),
      message(tomas.id, MessageType.PROMOTED_TO_TEAM_LEADER, "You are now the leader of the Blue Comets team.", 5, false),
      message(eva.id, MessageType.TEAM_JOIN_REQUEST, "Filip Černý has requested to join the Copper Foxes team.", 1, false),
      message(lucia.id, MessageType.ACCEPTED_TO_TEAM, "You have been added to the Northern Lights team.", 30, true),
      message(katka.id, MessageType.ACCEPTED_TO_TEAM, "You have been added to the Copper Foxes team.", 28, true),
      message(jakub.id, MessageType.ACCEPTED_TO_TEAM, "You have been added to the Quiz Masters team.", 26, true),
      message(lucia.id, MessageType.TOURNAMENT_APPROVED, "Your tournament Darts Night has been approved.", 96, true),
      message(zuzana.id, MessageType.REMOVED_FROM_TEAM, "You have been removed from the Trivia Titans team.", 6, false),
    ],
  });

  console.info(`[seed] Complete. All demo accounts use the password: ${DEMO_PASSWORD}`);
  console.info("[seed] Admin account: admin@example.test");
};

try {
  await seed();
} catch (error) {
  console.error("[seed] Failed while creating seed data:", error);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
