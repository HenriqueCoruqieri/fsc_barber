-- AlterTable
ALTER TABLE "Barbershop" ADD COLUMN     "bookingWindowDays" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "cancellationDeadlineMinutes" INTEGER NOT NULL DEFAULT 120,
ADD COLUMN     "minBookingLeadMinutes" INTEGER NOT NULL DEFAULT 60;
