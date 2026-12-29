-- CreateTable
CREATE TABLE "BarberTimeBlock" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BarberTimeBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BarberTimeBlock_memberId_day_idx" ON "BarberTimeBlock"("memberId", "day");

-- CreateIndex
CREATE INDEX "BarberTimeBlock_barbershopId_day_idx" ON "BarberTimeBlock"("barbershopId", "day");

-- AddForeignKey
ALTER TABLE "BarberTimeBlock" ADD CONSTRAINT "BarberTimeBlock_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarberTimeBlock" ADD CONSTRAINT "BarberTimeBlock_memberId_barbershopId_fkey" FOREIGN KEY ("memberId", "barbershopId") REFERENCES "BarbershopMember"("id", "barbershopId") ON DELETE CASCADE ON UPDATE CASCADE;

