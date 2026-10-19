/*
  Warnings:

  - You are about to drop the column `admin_id` on the `tournaments` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tournaments" DROP CONSTRAINT "tournaments_admin_id_fkey";

-- AlterTable
ALTER TABLE "tournaments" DROP COLUMN "admin_id",
ADD COLUMN     "organizer_id" INTEGER;

-- AddForeignKey
ALTER TABLE "tournaments" ADD CONSTRAINT "tournaments_organizer_id_fkey" FOREIGN KEY ("organizer_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
