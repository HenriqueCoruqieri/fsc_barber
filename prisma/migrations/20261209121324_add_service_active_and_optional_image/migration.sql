-- AlterTable
ALTER TABLE "BarbershopService" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "imageUrl" DROP NOT NULL;
