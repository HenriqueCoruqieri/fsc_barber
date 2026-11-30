-- DeleteDuplicates
DELETE FROM "Booking" b
USING "Booking" o
WHERE b."serviceId" = o."serviceId"
  AND b."date" = o."date"
  AND (o."createdAt" < b."createdAt"
    OR (o."createdAt" = b."createdAt" AND o."id" < b."id"));

-- CreateIndex
CREATE UNIQUE INDEX "Booking_serviceId_date_key" ON "Booking"("serviceId", "date");
