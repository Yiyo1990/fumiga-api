import { Module } from '@nestjs/common';
import { ClosureValidationService } from './closure-validation.service.js';
import { ServiceClosureController } from './service-closure.controller.js';
import { ServiceClosureService } from './service-closure.service.js';
import { SignatureStorageService } from './signature-storage.service.js';

@Module({
  controllers: [ServiceClosureController],
  providers: [ServiceClosureService, ClosureValidationService, SignatureStorageService],
  exports: [ServiceClosureService],
})
export class ServiceClosureModule {}