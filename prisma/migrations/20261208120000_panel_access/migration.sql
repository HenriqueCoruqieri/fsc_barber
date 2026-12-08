-- CreateEnum
CREATE TYPE "BarbershopRole" AS ENUM ('OWNER', 'BARBER');

-- CreateTable
CREATE TABLE "BarbershopMember" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "barbershopId" TEXT NOT NULL,
    "role" "BarbershopRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BarbershopMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BarbershopMember_userId_key" ON "BarbershopMember"("userId");

-- CreateIndex
CREATE INDEX "BarbershopMember_barbershopId_idx" ON "BarbershopMember"("barbershopId");

-- AddForeignKey
ALTER TABLE "BarbershopMember" ADD CONSTRAINT "BarbershopMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BarbershopMember" ADD CONSTRAINT "BarbershopMember_barbershopId_fkey" FOREIGN KEY ("barbershopId") REFERENCES "Barbershop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

