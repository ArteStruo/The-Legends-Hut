import { Global, Module } from '@nestjs/common';
import { SettingsController } from './settings.controller.js';
import { SettingsService } from './settings.service.js';
import { WebRevalidator } from '../common/web-revalidator.js';

@Global()
@Module({
  controllers: [SettingsController],
  providers: [SettingsService, WebRevalidator],
  exports: [SettingsService, WebRevalidator],
})
export class SettingsModule {}
