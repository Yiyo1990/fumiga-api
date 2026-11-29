import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthController } from './health.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard.js';
import { RolesGuard } from './auth/guards/roles.guard.js';
import { AppConfigModule } from './config/config.module.js';
import { ClientsModule } from './clients/clients.module.js';
import { DeviceEvidenceOrganismsModule } from './device-evidence-organisms/device-evidence-organisms.module.js';
import { DevicesModule } from './devices/devices.module.js';
import { EvidenceOrganismsModule } from './evidence-organisms/evidence-organisms.module.js';
import { FormCatalogsModule } from './form-catalogs/form-catalogs.module.js';
import { InspectionsModule } from './inspections/inspections.module.js';
import { InstallationsModule } from './installations/installations.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ServiceClosureModule } from './service-closure/service-closure.module.js';
import { ServicesModule } from './services/services.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    AppConfigModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    InstallationsModule,
    ClientsModule,
    DevicesModule,
    FormCatalogsModule,
    EvidenceOrganismsModule,
    DeviceEvidenceOrganismsModule,
    ServicesModule,
    InspectionsModule,
    ServiceClosureModule,
  ],
  controllers: [AppController, HealthController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
