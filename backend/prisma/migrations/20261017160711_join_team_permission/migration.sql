/*
  Warnings:

  - Added the required column `permitted_to_join` to the `teams_members` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "teams_members" ADD COLUMN     "permitted_to_join" BOOLEAN NOT NULL;
