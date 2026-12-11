-- AlterTable
ALTER TABLE "BarbershopMember" ADD COLUMN     "takesBookings" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "barberId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Booking_barberId_date_key" ON "Booking"("barberId", "date");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_barberId_fkey" FOREIGN KEY ("barberId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Data
UPDATE "BarbershopMember" SET "takesBookings" = false WHERE "role" = 'OWNER';
