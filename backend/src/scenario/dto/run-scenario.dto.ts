import { IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ScenarioType {
  SYSTEM_ERROR = 'system_error',
  HIGH_LOAD = 'high_load',
  SLOW_QUERY = 'slow_query',
  PAYMENT_FAILED = 'payment_failed',
  CASCADE_FAILURE = 'cascade_failure', // Bonus scenario
}

export class RunScenarioDto {
  @ApiProperty({
    enum: ScenarioType,
    description: 'Scenario to execute',
    example: ScenarioType.SYSTEM_ERROR,
  })
  @IsEnum(ScenarioType)
  scenarioType: ScenarioType;

  @ApiPropertyOptional({
    description: 'Optional key-value metadata forwarded to logs',
    example: { triggered_by: 'manual' },
  })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
