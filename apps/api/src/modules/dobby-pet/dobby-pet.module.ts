import { Module } from '@nestjs/common';

import { PrismaModule } from '@/prisma/prisma.module';
import { CaslModule } from '@/modules/auth/casl';

import { AccountAccessService } from './lib/account-access.service';

import { AccountController } from './account/account.controller';
import { AccountService } from './account/account.service';

import { AnimalsController } from './animals/animals.controller';
import { AnimalsService } from './animals/animals.service';

import { VaccinationsController } from './vaccinations/vaccinations.controller';
import { VaccinationsService } from './vaccinations/vaccinations.service';

import { LabReportsController } from './lab-reports/lab-reports.controller';
import { LabReportsService } from './lab-reports/lab-reports.service';

import { WeightsController } from './weights/weights.controller';
import { WeightsService } from './weights/weights.service';

import { MedicationsController } from './medications/medications.controller';
import { MedicationsService } from './medications/medications.service';

import { ConditionsController } from './conditions/conditions.controller';
import { ConditionsService } from './conditions/conditions.service';

import { AllergiesController } from './allergies/allergies.controller';
import { AllergiesService } from './allergies/allergies.service';

import { DocumentsController } from './documents/documents.controller';
import { DocumentsService } from './documents/documents.service';

import { BreedingRecordsController } from './breeding-records/breeding-records.controller';
import { BreedingRecordsService } from './breeding-records/breeding-records.service';

import { HealthTestsController } from './health-tests/health-tests.controller';
import { HealthTestsService } from './health-tests/health-tests.service';

import { AnimalShareLinksController } from './sharing/animal-share-links.controller';
import { ShareLinksController } from './sharing/share-links.controller';
import { ShareController } from './sharing/share.controller';
import { SharingService } from './sharing/sharing.service';

import { LittersController } from './litters/litters.controller';
import { LittersService } from './litters/litters.service';

import { RemindersController } from './reminders/reminders.controller';
import { RemindersService } from './reminders/reminders.service';

/**
 * Dobby Pet domain — pet health records. One module, split into per-resource
 * controllers/services/dto subfolders (see apps/api/CLAUDE.md "How to
 * extend"). Auth scoping (Person → Account via holder/AccountMember) lives
 * in lib/account-access.service.ts and is shared by every resource service.
 */
@Module({
  imports: [PrismaModule, CaslModule],
  controllers: [
    AccountController,
    AnimalsController,
    VaccinationsController,
    LabReportsController,
    WeightsController,
    MedicationsController,
    ConditionsController,
    AllergiesController,
    DocumentsController,
    BreedingRecordsController,
    HealthTestsController,
    AnimalShareLinksController,
    ShareLinksController,
    ShareController,
    LittersController,
    RemindersController,
  ],
  providers: [
    AccountAccessService,
    AccountService,
    AnimalsService,
    VaccinationsService,
    LabReportsService,
    WeightsService,
    MedicationsService,
    ConditionsService,
    AllergiesService,
    DocumentsService,
    BreedingRecordsService,
    HealthTestsService,
    SharingService,
    LittersService,
    RemindersService,
  ],
})
export class DobbyPetModule {}
