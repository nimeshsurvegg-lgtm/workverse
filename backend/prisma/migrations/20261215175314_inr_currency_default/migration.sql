-- AlterTable
ALTER TABLE "Booking" ALTER COLUMN "currency" SET DEFAULT 'INR';

-- AlterTable
ALTER TABLE "CandidateProfile" ALTER COLUMN "salaryCurrency" SET DEFAULT 'INR';

-- AlterTable
ALTER TABLE "JobRole" ALTER COLUMN "salaryCurrency" SET DEFAULT 'INR';

-- AlterTable
ALTER TABLE "Payment" ALTER COLUMN "currency" SET DEFAULT 'INR';

-- AlterTable
ALTER TABLE "WorkspaceListing" ALTER COLUMN "currency" SET DEFAULT 'INR';
