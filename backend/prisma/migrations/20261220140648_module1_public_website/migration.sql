-- CreateEnum
CREATE TYPE "EnquiryCategory" AS ENUM ('GENERAL', 'EMPLOYER', 'WORKSPACE_PROVIDER', 'PARTNERSHIP', 'SUPPORT');

-- CreateEnum
CREATE TYPE "PricingAudience" AS ENUM ('CANDIDATE', 'EMPLOYER', 'PROVIDER');

-- CreateTable
CREATE TABLE "PublicContent" (
    "id" TEXT NOT NULL,
    "pageSlug" TEXT NOT NULL,
    "sectionKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "body" TEXT,
    "contentData" JSONB,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PricingPlan" (
    "id" TEXT NOT NULL,
    "audienceType" "PricingAudience" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DOUBLE PRECISION,
    "billingPeriod" TEXT NOT NULL DEFAULT 'TBD',
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "isAvailable" BOOLEAN NOT NULL DEFAULT false,
    "badgeLabel" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PricingPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PricingFeature" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "featureName" TEXT NOT NULL,
    "description" TEXT,
    "availabilityStatus" TEXT NOT NULL DEFAULT 'PLANNED',
    "displayOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PricingFeature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicEnquiry" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "mobile" TEXT,
    "category" "EnquiryCategory" NOT NULL DEFAULT 'GENERAL',
    "message" TEXT NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublicEnquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUBSCRIBED',
    "consentAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PublicAnalyticsEvent" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "pagePath" TEXT NOT NULL,
    "sessionIdentifier" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublicAnalyticsEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PublicContent_pageSlug_status_idx" ON "PublicContent"("pageSlug", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PublicContent_pageSlug_sectionKey_key" ON "PublicContent"("pageSlug", "sectionKey");

-- CreateIndex
CREATE INDEX "PricingPlan_audienceType_isPublished_displayOrder_idx" ON "PricingPlan"("audienceType", "isPublished", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "PricingPlan_audienceType_name_key" ON "PricingPlan"("audienceType", "name");

-- CreateIndex
CREATE INDEX "PricingFeature_planId_displayOrder_idx" ON "PricingFeature"("planId", "displayOrder");

-- CreateIndex
CREATE INDEX "PublicEnquiry_status_createdAt_idx" ON "PublicEnquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PublicEnquiry_email_idx" ON "PublicEnquiry"("email");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_email_key" ON "NewsletterSubscriber"("email");

-- CreateIndex
CREATE INDEX "PublicAnalyticsEvent_eventType_createdAt_idx" ON "PublicAnalyticsEvent"("eventType", "createdAt");

-- CreateIndex
CREATE INDEX "PublicAnalyticsEvent_pagePath_idx" ON "PublicAnalyticsEvent"("pagePath");

-- AddForeignKey
ALTER TABLE "PricingFeature" ADD CONSTRAINT "PricingFeature_planId_fkey" FOREIGN KEY ("planId") REFERENCES "PricingPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
