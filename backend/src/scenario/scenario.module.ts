import { Module } from '@nestjs/common';
import { ScenarioController } from './scenario.controller';
import { ScenarioService } from './scenario.service';
import { PrismaService } from './prisma.service';

@Module({
  providers: [ScenarioService, PrismaService],
  controllers: [ScenarioController],
})
export class ScenarioModule {}
