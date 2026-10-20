-- AlterTable
ALTER TABLE "tournaments" ADD COLUMN     "admin_id" INTEGER;

-- AddForeignKey
ALTER TABLE "tournaments" ADD CONSTRAINT "tournaments_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
