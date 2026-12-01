-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "barbershopId" TEXT;

-- Backfill
UPDATE "Booking" b
SET "barbershopId" = s."barbershopId"
FROM "BarbershopService" s
WHERE s."id" = b."serviceId";

-- DeleteDuplicates
DELETE FROM "Booking" b
USING "Booking" o
WHERE b."barbershopId" = o."barbershopId"
  AND b."date" = o."date"
  AND (o."createdAt" < b."createdAt"
    OR (o."createdAt" = b."createdAt" AND o."id" < b."id"));

-- AlterTable
ALTER TABLE "Booking" ALTER COLUMN "barbershopId" SET NOT NULL;

-- DropForeignKey
ALTER TABLE "Booking" DROP CONSTRAINT "Booking_serviceId_fkey";

-- DropIndex
DROP INDEX "Booking_serviceId_date_key";

-- CreateIndex
CREATE UNIQUE INDEX "BarbershopService_id_barbershopId_key" ON "BarbershopService"("id", "barbershopId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_barbershopId_date_key" ON "Booking"("barbershopId", "date");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_serviceId_barbershopId_fkey" FOREIGN KEY ("serviceId", "barbershopId") REFERENCES "BarbershopService"("id", "barbershopId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
