import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScenarioModule } from './scenario/scenario.module';
import { MetricsModule } from './metrics/metrics.module';
import { LokiModule } from './loki/loki.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MetricsModule,
    LokiModule,
    ScenarioModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
