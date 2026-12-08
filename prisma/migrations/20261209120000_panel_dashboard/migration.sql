-- AlterTable
ALTER TABLE "BarbershopService" ADD COLUMN     "durationMinutes" INTEGER NOT NULL DEFAULT 30;

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "priceAtBooking" DECIMAL(10,2);

UPDATE "Booking" k
SET "priceAtBooking" = s."price"
FROM "BarbershopService" s
WHERE s."id" = k."serviceId" AND s."barbershopId" = k."barbershopId";

ALTER TABLE "Booking" ALTER COLUMN "priceAtBooking" SET NOT NULL;

-- CreateTable
CREATE TABLE "BarbershopOpeningHour" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "opensAt" INTEGER,
    "closesAt" INTEGER,

    CONSTRAINT "BarbershopOpeningHour_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BarbershopOpeningHour_barbershopId_weekday_key" ON "BarbershopOpeningHour"("barbershopId", "weekday");

-- AddForeignKey
ALTER TABLE "BarbershopOpeningHour" ADD CONSTRAINT "BarbershopOpeningHour_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "BarbershopOpeningHour" ("id", "barbershopId", "weekday", "opensAt", "closesAt")
SELECT gen_random_uuid()::text, b."id", d, 480, 1080
FROM "Barbershop" b
CROSS JOIN generate_series(0, 6) AS d;
