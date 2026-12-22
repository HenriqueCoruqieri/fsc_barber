-- CreateTable
CREATE TABLE "BarberService" (
    "memberId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,

    CONSTRAINT "BarberService_pkey" PRIMARY KEY ("memberId","serviceId")
);

-- CreateIndex
CREATE INDEX "BarberService_serviceId_idx" ON "BarberService"("serviceId");

-- CreateIndex
CREATE UNIQUE INDEX "BarbershopMember_id_barbershopId_key" ON "BarbershopMember"("id", "barbershopId");

-- AddForeignKey
ALTER TABLE "BarberService" ADD CONSTRAINT "BarberService_memberId_barbershopId_fkey" FOREIGN KEY ("memberId", "barbershopId") REFERENCES "BarbershopMember"("id", "barbershopId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarberService" ADD CONSTRAINT "BarberService_serviceId_barbershopId_fkey" FOREIGN KEY ("serviceId", "barbershopId") REFERENCES "BarbershopService"("id", "barbershopId") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "BarberService" ("memberId", "serviceId", "barbershopId")
SELECT m."id", s."id", m."barbershopId"
FROM "BarbershopMember" m
JOIN "BarbershopService" s ON s."barbershopId" = m."barbershopId";
