import { Global, Module } from '@nestjs/common';
import { LokiService } from './loki.service';

@Global()
@Module({
  providers: [LokiService],
  exports: [LokiService],
})
export class LokiModule {}
