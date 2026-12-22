CREATE TYPE "BusinessType" AS ENUM ('RETAIL', 'WHOLESALE');
CREATE TYPE "BusinessVerificationStatus" AS ENUM ('UNVERIFIED', 'PENDING', 'VERIFIED', 'REJECTED');

ALTER TABLE "Business"
ADD COLUMN "businessType" "BusinessType" NOT NULL DEFAULT 'RETAIL',
ADD COLUMN "region" TEXT,
ADD COLUMN "district" TEXT,
ADD COLUMN "ward" TEXT,
ADD COLUMN "street" TEXT,
ADD COLUMN "addressDetails" TEXT,
ADD COLUMN "verificationStatus" "BusinessVerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
ADD COLUMN "licenseFileName" TEXT,
ADD COLUMN "licenseMimeType" TEXT,
ADD COLUMN "licenseData" BYTEA,
ADD COLUMN "licenseSize" INTEGER,
ADD COLUMN "verificationSubmittedAt" TIMESTAMP(3),
ADD COLUMN "verificationReviewedAt" TIMESTAMP(3);
