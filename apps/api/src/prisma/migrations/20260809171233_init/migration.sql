-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'INVITED', 'LOCKED', 'DISABLED');

-- CreateEnum
CREATE TYPE "PersonRole" AS ENUM ('OWNER', 'CO_OWNER', 'VET', 'BREEDER');

-- CreateEnum
CREATE TYPE "AccountKind" AS ENUM ('OWNER', 'VET_LINK', 'BREEDER');

-- CreateEnum
CREATE TYPE "Species" AS ENUM ('DOG', 'CAT');

-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "DatePrecision" AS ENUM ('DAY', 'MONTH', 'YEAR');

-- CreateEnum
CREATE TYPE "AnimalStatus" AS ENUM ('ACTIVE', 'DECEASED');

-- CreateEnum
CREATE TYPE "Provenance" AS ENUM ('VET', 'IMPORTED', 'OCR', 'DEVICE', 'OWNER');

-- CreateEnum
CREATE TYPE "ConditionStatus" AS ENUM ('MANAGED', 'MONITORED');

-- CreateEnum
CREATE TYPE "MedicationStatus" AS ENUM ('ACTIVE', 'STOPPED');

-- CreateEnum
CREATE TYPE "DocumentExtraction" AS ENUM ('COMPLETE', 'PARTIAL', 'FAILED');

-- CreateEnum
CREATE TYPE "ShareLinkStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "ReminderState" AS ENUM ('OVERDUE', 'DUE', 'UPCOMING');

-- CreateTable
CREATE TABLE "Role" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "id" UUID NOT NULL,
    "roleId" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "subject" TEXT NOT NULL,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedAt" TIMESTAMP(3),
    "roleId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Organization" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'App',
    "branding" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Person" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "name" TEXT NOT NULL,
    "role" "PersonRole" NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "city" TEXT,
    "regNo" TEXT,
    "clinicId" UUID,

    CONSTRAINT "Person_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Clinic" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "phone" TEXT,

    CONSTRAINT "Clinic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lab" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "clinicId" UUID,

    CONSTRAINT "Lab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferenceRange" (
    "id" UUID NOT NULL,
    "labId" UUID NOT NULL,
    "species" "Species" NOT NULL,
    "analyte" TEXT NOT NULL,
    "low" DOUBLE PRECISION,
    "high" DOUBLE PRECISION,
    "unit" TEXT,

    CONSTRAINT "ReferenceRange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" UUID NOT NULL,
    "kind" "AccountKind" NOT NULL,
    "holderId" UUID NOT NULL,
    "kennelName" TEXT,
    "kennelPrefix" TEXT,
    "createdAt" TIMESTAMP(3),
    "note" TEXT,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountMember" (
    "accountId" UUID NOT NULL,
    "personId" UUID NOT NULL,

    CONSTRAINT "AccountMember_pkey" PRIMARY KEY ("accountId","personId")
);

-- CreateTable
CREATE TABLE "Animal" (
    "id" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "callName" TEXT NOT NULL,
    "registeredName" TEXT,
    "species" "Species" NOT NULL,
    "breed" TEXT NOT NULL,
    "sex" "Sex" NOT NULL,
    "neutered" BOOLEAN NOT NULL DEFAULT false,
    "dobValue" TEXT NOT NULL,
    "dobPrecision" "DatePrecision" NOT NULL,
    "dobEstimated" BOOLEAN NOT NULL DEFAULT false,
    "adopted" TEXT,
    "historyBefore" TEXT,
    "microchip" TEXT,
    "chipImplanted" TEXT,
    "currentWeightKg" DOUBLE PRECISION,
    "currentWeightOn" TEXT,
    "status" "AnimalStatus" NOT NULL DEFAULT 'ACTIVE',
    "deceasedOn" TEXT,
    "caesareanCount" INTEGER,
    "caesareanLimit" INTEGER,
    "note" TEXT,

    CONSTRAINT "Animal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vaccination" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "disease" TEXT[],
    "product" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "batch" TEXT NOT NULL,
    "expiry" TEXT NOT NULL,
    "givenOn" TEXT NOT NULL,
    "datePrecision" "DatePrecision" NOT NULL DEFAULT 'DAY',
    "site" TEXT,
    "courseRole" TEXT,
    "validUntil" TEXT,
    "provenance" "Provenance" NOT NULL,
    "recordedById" UUID,
    "clinicId" UUID,
    "flag" TEXT,
    "note" TEXT,

    CONSTRAINT "Vaccination_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabReport" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "labId" UUID NOT NULL,
    "sampledOn" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "requestedById" UUID,
    "provenance" "Provenance" NOT NULL,
    "documentId" UUID,
    "note" TEXT,

    CONSTRAINT "LabReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabAnalyte" (
    "id" UUID NOT NULL,
    "labReportId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "value" DOUBLE PRECISION,
    "unit" TEXT,
    "refLow" DOUBLE PRECISION,
    "refHigh" DOUBLE PRECISION,
    "hasRange" BOOLEAN NOT NULL DEFAULT true,
    "flag" TEXT,

    CONSTRAINT "LabAnalyte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Weight" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "on" TEXT NOT NULL,
    "kg" DOUBLE PRECISION NOT NULL,
    "provenance" "Provenance" NOT NULL,
    "recordedById" UUID,
    "note" TEXT,

    CONSTRAINT "Weight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Condition" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "diagnosedOn" TEXT NOT NULL,
    "status" "ConditionStatus" NOT NULL,
    "provenance" "Provenance" NOT NULL,
    "recordedById" UUID,
    "note" TEXT,

    CONSTRAINT "Condition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Allergy" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "substance" TEXT NOT NULL,
    "reaction" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "recordedOn" TEXT NOT NULL,
    "provenance" "Provenance" NOT NULL,
    "recordedById" UUID,
    "showOnEmergencyCard" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Allergy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Medication" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "activeIngredient" TEXT,
    "dose" TEXT NOT NULL,
    "startedOn" TEXT NOT NULL,
    "reviewOn" TEXT,
    "nextDue" TEXT,
    "status" "MedicationStatus" NOT NULL DEFAULT 'ACTIVE',
    "provenance" "Provenance" NOT NULL,
    "recordedById" UUID,
    "conditionId" UUID,

    CONSTRAINT "Medication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Document" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "filename" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "pages" INTEGER NOT NULL,
    "sizeKb" INTEGER NOT NULL,
    "addedOn" TEXT NOT NULL,
    "extraction" "DocumentExtraction" NOT NULL,
    "recordsCreated" INTEGER NOT NULL DEFAULT 0,
    "confidence" TEXT,
    "failureReason" TEXT,
    "note" TEXT,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShareLink" (
    "id" UUID NOT NULL,
    "animalId" UUID,
    "createdById" UUID NOT NULL,
    "createdAt" TEXT NOT NULL,
    "expiresAt" TEXT,
    "status" "ShareLinkStatus" NOT NULL DEFAULT 'ACTIVE',
    "openedById" UUID,
    "openedAt" TEXT,
    "scopes" TEXT[],
    "excluded" TEXT[],
    "grantedToClinicId" UUID,
    "kind" TEXT,
    "note" TEXT,

    CONSTRAINT "ShareLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Litter" (
    "id" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "damId" UUID NOT NULL,
    "sireId" UUID NOT NULL,
    "whelpedOn" TEXT NOT NULL,
    "delivery" TEXT NOT NULL,
    "liveBorn" INTEGER NOT NULL,
    "stillborn" INTEGER NOT NULL DEFAULT 0,
    "weighingSchedule" TEXT NOT NULL,
    "corridorLowerAtBirth" INTEGER NOT NULL,
    "corridorLowerPerDay" DOUBLE PRECISION NOT NULL,
    "corridorUpperAtBirth" INTEGER NOT NULL,
    "corridorUpperPerDay" DOUBLE PRECISION NOT NULL,
    "note" TEXT,

    CONSTRAINT "Litter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Puppy" (
    "id" UUID NOT NULL,
    "litterId" UUID NOT NULL,
    "letter" TEXT NOT NULL,
    "collar" TEXT NOT NULL,
    "collarEn" TEXT NOT NULL,
    "collarHex" TEXT NOT NULL,
    "sex" "Sex" NOT NULL,
    "birthG" INTEGER NOT NULL,
    "microchip" TEXT,
    "chipNote" TEXT,
    "flagged" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL,

    CONSTRAINT "Puppy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PuppyWeight" (
    "id" UUID NOT NULL,
    "puppyId" UUID NOT NULL,
    "day" INTEGER NOT NULL,
    "on" TEXT NOT NULL,
    "g" INTEGER NOT NULL,

    CONSTRAINT "PuppyWeight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BreedingRecord" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "on" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "provenance" "Provenance" NOT NULL,
    "recordedById" UUID,
    "caesarean" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,

    CONSTRAINT "BreedingRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealthTest" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "test" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "on" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "note" TEXT,

    CONSTRAINT "HealthTest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reminder" (
    "id" UUID NOT NULL,
    "animalId" UUID NOT NULL,
    "what" TEXT NOT NULL,
    "state" "ReminderState" NOT NULL,
    "days" INTEGER NOT NULL,
    "dueOn" TEXT NOT NULL,
    "fromRef" TEXT,

    CONSTRAINT "Reminder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "Role"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Role_slug_key" ON "Role"("slug");

-- CreateIndex
CREATE INDEX "RolePermission_roleId_idx" ON "RolePermission"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "RolePermission_roleId_action_subject_key" ON "RolePermission"("roleId", "action", "subject");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_roleId_idx" ON "User"("roleId");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "RefreshToken_tokenHash_idx" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Person_userId_key" ON "Person"("userId");

-- CreateIndex
CREATE INDEX "Person_clinicId_idx" ON "Person"("clinicId");

-- CreateIndex
CREATE INDEX "Lab_clinicId_idx" ON "Lab"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "ReferenceRange_labId_species_analyte_key" ON "ReferenceRange"("labId", "species", "analyte");

-- CreateIndex
CREATE INDEX "Account_holderId_idx" ON "Account"("holderId");

-- CreateIndex
CREATE INDEX "Animal_accountId_idx" ON "Animal"("accountId");

-- CreateIndex
CREATE INDEX "Vaccination_animalId_idx" ON "Vaccination"("animalId");

-- CreateIndex
CREATE INDEX "LabReport_animalId_idx" ON "LabReport"("animalId");

-- CreateIndex
CREATE INDEX "LabAnalyte_labReportId_idx" ON "LabAnalyte"("labReportId");

-- CreateIndex
CREATE INDEX "Weight_animalId_idx" ON "Weight"("animalId");

-- CreateIndex
CREATE INDEX "Condition_animalId_idx" ON "Condition"("animalId");

-- CreateIndex
CREATE INDEX "Allergy_animalId_idx" ON "Allergy"("animalId");

-- CreateIndex
CREATE INDEX "Medication_animalId_idx" ON "Medication"("animalId");

-- CreateIndex
CREATE INDEX "Document_animalId_idx" ON "Document"("animalId");

-- CreateIndex
CREATE INDEX "ShareLink_animalId_idx" ON "ShareLink"("animalId");

-- CreateIndex
CREATE INDEX "Litter_accountId_idx" ON "Litter"("accountId");

-- CreateIndex
CREATE INDEX "Puppy_litterId_idx" ON "Puppy"("litterId");

-- CreateIndex
CREATE INDEX "PuppyWeight_puppyId_idx" ON "PuppyWeight"("puppyId");

-- CreateIndex
CREATE INDEX "BreedingRecord_animalId_idx" ON "BreedingRecord"("animalId");

-- CreateIndex
CREATE INDEX "HealthTest_animalId_idx" ON "HealthTest"("animalId");

-- CreateIndex
CREATE INDEX "Reminder_animalId_idx" ON "Reminder"("animalId");

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Person" ADD CONSTRAINT "Person_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Person" ADD CONSTRAINT "Person_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lab" ADD CONSTRAINT "Lab_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferenceRange" ADD CONSTRAINT "ReferenceRange_labId_fkey" FOREIGN KEY ("labId") REFERENCES "Lab"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_holderId_fkey" FOREIGN KEY ("holderId") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountMember" ADD CONSTRAINT "AccountMember_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountMember" ADD CONSTRAINT "AccountMember_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Animal" ADD CONSTRAINT "Animal_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vaccination" ADD CONSTRAINT "Vaccination_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vaccination" ADD CONSTRAINT "Vaccination_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vaccination" ADD CONSTRAINT "Vaccination_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "Clinic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabReport" ADD CONSTRAINT "LabReport_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabReport" ADD CONSTRAINT "LabReport_labId_fkey" FOREIGN KEY ("labId") REFERENCES "Lab"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabReport" ADD CONSTRAINT "LabReport_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabAnalyte" ADD CONSTRAINT "LabAnalyte_labReportId_fkey" FOREIGN KEY ("labReportId") REFERENCES "LabReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Weight" ADD CONSTRAINT "Weight_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Weight" ADD CONSTRAINT "Weight_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Condition" ADD CONSTRAINT "Condition_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Condition" ADD CONSTRAINT "Condition_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allergy" ADD CONSTRAINT "Allergy_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allergy" ADD CONSTRAINT "Allergy_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medication" ADD CONSTRAINT "Medication_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medication" ADD CONSTRAINT "Medication_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medication" ADD CONSTRAINT "Medication_conditionId_fkey" FOREIGN KEY ("conditionId") REFERENCES "Condition"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Document" ADD CONSTRAINT "Document_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShareLink" ADD CONSTRAINT "ShareLink_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShareLink" ADD CONSTRAINT "ShareLink_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "Person"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShareLink" ADD CONSTRAINT "ShareLink_openedById_fkey" FOREIGN KEY ("openedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShareLink" ADD CONSTRAINT "ShareLink_grantedToClinicId_fkey" FOREIGN KEY ("grantedToClinicId") REFERENCES "Clinic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Litter" ADD CONSTRAINT "Litter_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Litter" ADD CONSTRAINT "Litter_damId_fkey" FOREIGN KEY ("damId") REFERENCES "Animal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Litter" ADD CONSTRAINT "Litter_sireId_fkey" FOREIGN KEY ("sireId") REFERENCES "Animal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Puppy" ADD CONSTRAINT "Puppy_litterId_fkey" FOREIGN KEY ("litterId") REFERENCES "Litter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PuppyWeight" ADD CONSTRAINT "PuppyWeight_puppyId_fkey" FOREIGN KEY ("puppyId") REFERENCES "Puppy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BreedingRecord" ADD CONSTRAINT "BreedingRecord_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BreedingRecord" ADD CONSTRAINT "BreedingRecord_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "Person"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HealthTest" ADD CONSTRAINT "HealthTest_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
