import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { BillingModule } from '../billing/billing.module';
import { PentestCreditsController } from './pentest-credits.controller';
import { PentestCreditsService } from './pentest-credits.service';
import { PentestFindingContextsController } from './pentest-finding-contexts.controller';
import { PentestFindingContextsService } from './pentest-finding-contexts.service';
import { SecurityPenetrationTestsController } from './security-penetration-tests.controller';
import { SecurityPenetrationTestsService } from './security-penetration-tests.service';

@Module({
  imports: [AuthModule, BillingModule],
  controllers: [
    SecurityPenetrationTestsController,
    PentestCreditsController,
    PentestFindingContextsController,
  ],
  providers: [
    SecurityPenetrationTestsService,
    PentestCreditsService,
    PentestFindingContextsService,
  ],
  exports: [PentestCreditsService],
})
export class SecurityPenetrationTestsModule {}

// Keep the compliance API available when the external integration is unconfigured.
export const configuredPentestModules = process.env.MACED_API_KEY?.trim()
  ? [SecurityPenetrationTestsModule]
  : [];
