-- CreateTable
CREATE TABLE "BarbershopClosure" (
    "id" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "startDay" DATE NOT NULL,
    "endDay" DATE NOT NULL,
    "opensAt" INTEGER,
    "closesAt" INTEGER,
    "title" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BarbershopClosure_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BarbershopClosure_barbershopId_endDay_idx" ON "BarbershopClosure"("barbershopId", "endDay");

-- AddForeignKey
ALTER TABLE "BarbershopClosure" ADD CONSTRAINT "BarbershopClosure_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

