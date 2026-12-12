-- DropIndex
DROP INDEX "Booking_barbershopId_date_key";

-- CreateIndex
CREATE INDEX "Booking_barbershopId_date_idx" ON "Booking"("barbershopId", "date");
