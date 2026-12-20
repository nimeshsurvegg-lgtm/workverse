-- CreateEnum
CREATE TYPE "RefundStatus" AS ENUM ('NOT_APPLICABLE', 'ELIGIBLE', 'REQUESTED', 'PROCESSING', 'PARTIALLY_REFUNDED', 'REFUNDED', 'FAILED', 'DISPUTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "BookingStatus" ADD VALUE 'DRAFT';
ALTER TYPE "BookingStatus" ADD VALUE 'HELD';
ALTER TYPE "BookingStatus" ADD VALUE 'CHECKED_IN';
ALTER TYPE "BookingStatus" ADD VALUE 'CHECKED_OUT';
ALTER TYPE "BookingStatus" ADD VALUE 'CANCELLATION_REQUESTED';
ALTER TYPE "BookingStatus" ADD VALUE 'NO_SHOW';
ALTER TYPE "BookingStatus" ADD VALUE 'DISPUTED';
ALTER TYPE "BookingStatus" ADD VALUE 'REFUNDED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "DeskStatus" ADD VALUE 'HELD';
ALTER TYPE "DeskStatus" ADD VALUE 'MAINTENANCE';
ALTER TYPE "DeskStatus" ADD VALUE 'BLOCKED';

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "accessRevoked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "buildingName" TEXT,
ADD COLUMN     "cancelReason" TEXT,
ADD COLUMN     "cancelledBy" TEXT,
ADD COLUMN     "checkedOutAt" TIMESTAMP(3),
ADD COLUMN     "extendedCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "floorName" TEXT,
ADD COLUMN     "lateFeeAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "overtimeMinutes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "refundAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "refundStatus" "RefundStatus" NOT NULL DEFAULT 'NOT_APPLICABLE',
ADD COLUMN     "termsAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "termsVersion" TEXT NOT NULL DEFAULT 'v1.0',
ADD COLUMN     "zoneName" TEXT;

-- AlterTable
ALTER TABLE "Desk" ADD COLUMN     "accessible" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "floorId" TEXT,
ADD COLUMN     "hasMonitor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasPower" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "posX" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "posY" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "restrictions" TEXT;

-- AlterTable
ALTER TABLE "Workspace" ADD COLUMN     "bufferMinutes" INTEGER NOT NULL DEFAULT 15,
ADD COLUMN     "buildingName" TEXT NOT NULL DEFAULT 'Main Tower',
ADD COLUMN     "entryInstructions" TEXT NOT NULL DEFAULT 'Present your QR Desk Pass at the reception desk with a valid photo ID.',
ADD COLUMN     "fullRefundHoursBefore" INTEGER NOT NULL DEFAULT 24,
ADD COLUMN     "graceMinutes" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "officeContact" TEXT NOT NULL DEFAULT '+91 98200 10001',
ADD COLUMN     "overtimeRatePerHour" DOUBLE PRECISION NOT NULL DEFAULT 150,
ADD COLUMN     "partialRefundPercent" INTEGER NOT NULL DEFAULT 50,
ADD COLUMN     "policyVersion" TEXT NOT NULL DEFAULT 'v1.0',
ADD COLUMN     "rulesJson" JSONB NOT NULL DEFAULT '{"idRequired":true,"food":"Pantry area only","smoking":"Strictly prohibited","noise":"Quiet focus zone","photography":"Own desk evidence only","emergency":"Use marked green emergency exit beside Washrooms"}',
ADD COLUMN     "sameDayAllowed" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "sameDayCutoff" TEXT NOT NULL DEFAULT '17:00',
ALTER COLUMN "cancellationPolicy" SET DEFAULT 'Free cancellation up to 24 hours before check-in. 50% demo refund inside 24h.';

-- CreateTable
CREATE TABLE "Floor" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "number" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "layoutJson" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Floor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingHold" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "deskId" TEXT NOT NULL,
    "bookingDate" DATE NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingHold_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingStatusHistory" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "fromStatus" TEXT NOT NULL,
    "toStatus" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccessEvent" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "reason" TEXT,
    "verifiedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccessEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvidenceFile" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "deskId" TEXT,
    "role" TEXT NOT NULL,
    "phase" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'CONDITION',
    "fileUrl" TEXT NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvidenceFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dispute" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "raisedById" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "providerResponse" TEXT,
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dispute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderUserBlock" (
    "id" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "isPermanent" BOOLEAN NOT NULL DEFAULT false,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProviderUserBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Floor_workspaceId_number_key" ON "Floor"("workspaceId", "number");

-- CreateIndex
CREATE INDEX "BookingHold_deskId_bookingDate_expiresAt_idx" ON "BookingHold"("deskId", "bookingDate", "expiresAt");

-- CreateIndex
CREATE INDEX "BookingHold_userId_expiresAt_idx" ON "BookingHold"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "BookingStatusHistory_bookingId_createdAt_idx" ON "BookingStatusHistory"("bookingId", "createdAt");

-- CreateIndex
CREATE INDEX "AccessEvent_bookingId_createdAt_idx" ON "AccessEvent"("bookingId", "createdAt");

-- CreateIndex
CREATE INDEX "EvidenceFile_bookingId_phase_idx" ON "EvidenceFile"("bookingId", "phase");

-- CreateIndex
CREATE INDEX "Dispute_bookingId_status_idx" ON "Dispute"("bookingId", "status");

-- CreateIndex
CREATE INDEX "ProviderUserBlock_providerId_isActive_idx" ON "ProviderUserBlock"("providerId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ProviderUserBlock_providerId_userId_key" ON "ProviderUserBlock"("providerId", "userId");

-- AddForeignKey
ALTER TABLE "Floor" ADD CONSTRAINT "Floor_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Desk" ADD CONSTRAINT "Desk_floorId_fkey" FOREIGN KEY ("floorId") REFERENCES "Floor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingHold" ADD CONSTRAINT "BookingHold_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingHold" ADD CONSTRAINT "BookingHold_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingHold" ADD CONSTRAINT "BookingHold_deskId_fkey" FOREIGN KEY ("deskId") REFERENCES "Desk"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingStatusHistory" ADD CONSTRAINT "BookingStatusHistory_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccessEvent" ADD CONSTRAINT "AccessEvent_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceFile" ADD CONSTRAINT "EvidenceFile_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceFile" ADD CONSTRAINT "EvidenceFile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceFile" ADD CONSTRAINT "EvidenceFile_deskId_fkey" FOREIGN KEY ("deskId") REFERENCES "Desk"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dispute" ADD CONSTRAINT "Dispute_raisedById_fkey" FOREIGN KEY ("raisedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderUserBlock" ADD CONSTRAINT "ProviderUserBlock_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderUserBlock" ADD CONSTRAINT "ProviderUserBlock_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
