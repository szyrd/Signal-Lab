import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ScenarioService } from './scenario.service';
import { RunScenarioDto } from './dto/run-scenario.dto';

@ApiTags('scenarios')
@Controller('api/scenarios')
export class ScenarioController {
  constructor(private readonly scenarios: ScenarioService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Execute a scenario and record the result' })
  @ApiResponse({ status: 201, description: 'Scenario executed' })
  run(@Body() dto: RunScenarioDto) {
    return this.scenarios.run(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List recent scenario runs' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 50 })
  list(
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ) {
    return this.scenarios.list(limit);
  }
}
