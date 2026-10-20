/*
  Warnings:

  - You are about to drop the column `can_participate` on the `participants` table. All the data in the column will be lost.
  - You are about to drop the column `permitted_to_join` on the `teams_members` table. All the data in the column will be lost.
  - You are about to drop the column `permitted` on the `tournaments` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "RequestState" AS ENUM ('APPROVED', 'REJECTED', 'UNHANDLED');

-- AlterTable
ALTER TABLE "participants" DROP COLUMN "can_participate",
ADD COLUMN     "join_request_state" "RequestState" NOT NULL DEFAULT 'UNHANDLED';

-- AlterTable
ALTER TABLE "teams_members" DROP COLUMN "permitted_to_join",
ADD COLUMN     "join_request_state" "RequestState" NOT NULL DEFAULT 'UNHANDLED';

-- AlterTable
ALTER TABLE "tournaments" DROP COLUMN "permitted",
ADD COLUMN     "permission_request_state" "RequestState" NOT NULL DEFAULT 'UNHANDLED';
