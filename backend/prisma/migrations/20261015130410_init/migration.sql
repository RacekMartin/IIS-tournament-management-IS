-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('ACCEPTED_TO_TEAM', 'REMOVED_FROM_TEAM', 'UPCOMING_MATCH', 'MATCH_STARTED', 'MATCH_ENDED', 'PROMOTED_TO_TEAM_LEADER', 'PROMOTED_TO_ADMIN', 'DEMOTED_FROM_ADMIN', 'TOURNAMENT_CREATED', 'TOURNAMENT_PENDING_APPROVAL', 'TOURNAMENT_APPROVED', 'TOURNAMENT_REJECTED', 'TOURNAMENT_CANCELLED', 'TOURNAMENT_STARTED', 'TOURNAMENT_ENDED', 'REGISTRATION_PENDING', 'ACCEPTED_TO_TOURNAMENT', 'REMOVED_FROM_TOURNAMENT', 'TEAM_ACCEPTED_TO_TOURNAMENT', 'TEAM_REJECTED_FROM_TOURNAMENT');

-- CreateEnum
CREATE TYPE "TournamentState" AS ENUM ('CREATED', 'IN_PROGRESS', 'ENDED', 'CANCELLED');

-- CreateTable
CREATE TABLE "users" (
    "user_id" SERIAL NOT NULL,
    "first_name" VARCHAR(50) NOT NULL,
    "last_name" VARCHAR(50) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "is_admin" BOOLEAN NOT NULL DEFAULT false,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "users_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "ref_token_id" SERIAL NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,
    "ref_token_created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ref_token_expires_at" TIMESTAMPTZ NOT NULL,
    "user_id" INTEGER NOT NULL,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("ref_token_id")
);

-- CreateTable
CREATE TABLE "inbox_messages" (
    "msg_id" SERIAL NOT NULL,
    "msg_type" "MessageType" NOT NULL,
    "msg_content" VARCHAR(500) NOT NULL,
    "seen" BOOLEAN NOT NULL DEFAULT false,
    "message_created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receiver_id" INTEGER NOT NULL,

    CONSTRAINT "inbox_messages_pkey" PRIMARY KEY ("msg_id")
);

-- CreateTable
CREATE TABLE "teams" (
    "team_id" SERIAL NOT NULL,
    "team_name" VARCHAR(50) NOT NULL,
    "team_description" VARCHAR(255),
    "team_logo" VARCHAR(255),
    "members_limit" INTEGER NOT NULL,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "creator_id" INTEGER NOT NULL,
    "team_leader_id" INTEGER NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("team_id")
);

-- CreateTable
CREATE TABLE "teams_members" (
    "user_id" INTEGER NOT NULL,
    "team_id" INTEGER NOT NULL,

    CONSTRAINT "teams_members_pkey" PRIMARY KEY ("user_id","team_id")
);

-- CreateTable
CREATE TABLE "tournaments" (
    "tournament_id" SERIAL NOT NULL,
    "tournament_name" VARCHAR(50) NOT NULL,
    "tournament_description" VARCHAR(500),
    "tournament_start_datetime" TIMESTAMPTZ NOT NULL,
    "is_team_tournament" BOOLEAN NOT NULL,
    "max_num_participants" INTEGER NOT NULL,
    "max_team_size" INTEGER,
    "permitted" BOOLEAN NOT NULL DEFAULT false,
    "current_state" "TournamentState" NOT NULL DEFAULT 'CREATED',
    "creator_id" INTEGER NOT NULL,

    CONSTRAINT "tournaments_pkey" PRIMARY KEY ("tournament_id")
);

-- CreateTable
CREATE TABLE "participants" (
    "tournament_id" INTEGER NOT NULL,
    "participant_id" INTEGER NOT NULL,
    "can_participate" BOOLEAN NOT NULL DEFAULT false,
    "final_standing" INTEGER,
    "user_id" INTEGER,
    "team_id" INTEGER,

    CONSTRAINT "participants_pkey" PRIMARY KEY ("tournament_id","participant_id")
);

-- CreateTable
CREATE TABLE "matches" (
    "tournament_id" INTEGER NOT NULL,
    "round_number" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "match_start_datetime" TIMESTAMPTZ,
    "match_length_minutes" INTEGER,
    "side_a_pts" INTEGER,
    "side_b_pts" INTEGER,
    "note" VARCHAR(255),
    "side_a_id" INTEGER,
    "side_b_id" INTEGER,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("tournament_id","round_number","position")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "teams_team_name_key" ON "teams"("team_name");

-- CreateIndex
CREATE UNIQUE INDEX "tournaments_tournament_name_key" ON "tournaments"("tournament_name");

-- CreateIndex
CREATE UNIQUE INDEX "participants_tournament_id_user_id_key" ON "participants"("tournament_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "participants_tournament_id_team_id_key" ON "participants"("tournament_id", "team_id");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inbox_messages" ADD CONSTRAINT "inbox_messages_receiver_id_fkey" FOREIGN KEY ("receiver_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_team_leader_id_fkey" FOREIGN KEY ("team_leader_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams_members" ADD CONSTRAINT "teams_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams_members" ADD CONSTRAINT "teams_members_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("team_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tournaments" ADD CONSTRAINT "tournaments_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participants" ADD CONSTRAINT "participants_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("tournament_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participants" ADD CONSTRAINT "participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participants" ADD CONSTRAINT "participants_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "teams"("team_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("tournament_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_tournament_id_side_a_id_fkey" FOREIGN KEY ("tournament_id", "side_a_id") REFERENCES "participants"("tournament_id", "participant_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_tournament_id_side_b_id_fkey" FOREIGN KEY ("tournament_id", "side_b_id") REFERENCES "participants"("tournament_id", "participant_id") ON DELETE NO ACTION ON UPDATE CASCADE;
