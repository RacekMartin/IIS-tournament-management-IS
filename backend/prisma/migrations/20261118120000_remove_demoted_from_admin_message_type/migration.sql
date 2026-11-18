DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "inbox_messages"
        WHERE "msg_type" = 'DEMOTED_FROM_ADMIN'
    ) THEN
        RAISE EXCEPTION 'Cannot remove DEMOTED_FROM_ADMIN: inbox_messages contains rows with this message type. Handle those rows before applying this migration.';
    END IF;
END $$;

ALTER TABLE "inbox_messages"
    ALTER COLUMN "msg_type" TYPE TEXT USING "msg_type"::TEXT;

CREATE TYPE "MessageType_new" AS ENUM (
    'ACCEPTED_TO_TEAM',
    'REMOVED_FROM_TEAM',
    'UPCOMING_MATCH',
    'MATCH_STARTED',
    'MATCH_ENDED',
    'PROMOTED_TO_TEAM_LEADER',
    'PROMOTED_TO_ADMIN',
    'TOURNAMENT_CREATED',
    'TOURNAMENT_PENDING_APPROVAL',
    'TOURNAMENT_APPROVED',
    'TOURNAMENT_REJECTED',
    'TOURNAMENT_CANCELLED',
    'TOURNAMENT_STARTED',
    'TOURNAMENT_ENDED',
    'REGISTRATION_PENDING',
    'ACCEPTED_TO_TOURNAMENT',
    'REMOVED_FROM_TOURNAMENT',
    'TEAM_ACCEPTED_TO_TOURNAMENT',
    'TEAM_REJECTED_FROM_TOURNAMENT',
    'TEAM_JOIN_REQUEST',
    'TEAM_JOIN_REQUEST_REJECTED'
);

DROP TYPE "MessageType";

ALTER TYPE "MessageType_new" RENAME TO "MessageType";

ALTER TABLE "inbox_messages"
    ALTER COLUMN "msg_type" TYPE "MessageType"
    USING "msg_type"::"MessageType";
