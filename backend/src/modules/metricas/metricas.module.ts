import { Module } from '@nestjs/common';
import { GoogleAdsClient } from '../../integrations/google-ads.client';
import { MetaAdsClient } from '../../integrations/meta-ads.client';
import { MetricasController } from './metricas.controller';
import { MetricasService } from './metricas.service';

@Module({
  controllers: [MetricasController],
  providers: [MetricasService, GoogleAdsClient, MetaAdsClient],
  exports: [MetricasService],
})
export class MetricasModule {}
