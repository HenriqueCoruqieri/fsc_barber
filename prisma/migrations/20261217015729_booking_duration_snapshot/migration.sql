-- AlterTable
ALTER TABLE "Barbershop" ADD COLUMN     "slotIntervalMinutes" INTEGER NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "bufferAtBooking" INTEGER,
ADD COLUMN     "durationAtBooking" INTEGER;

UPDATE "Booking" b
SET "durationAtBooking" = s."durationMinutes",
    "bufferAtBooking" = bs."slotIntervalMinutes"
FROM "BarbershopService" s, "Barbershop" bs
WHERE s."id" = b."serviceId" AND bs."id" = b."barbershopId";

ALTER TABLE "Booking" ALTER COLUMN "durationAtBooking" SET NOT NULL;
ALTER TABLE "Booking" ALTER COLUMN "bufferAtBooking" SET NOT NULL;
