import { Injectable, Logger } from '@nestjs/common';
import * as Sentry from '@sentry/node';
import { MetricsService } from '../metrics/metrics.service';
import { LokiService } from '../loki/loki.service';
import { PrismaService } from './prisma.service';
import { RunScenarioDto, ScenarioType } from './dto/run-scenario.dto';

export interface ScenarioResult {
  id: string;
  scenarioType: string;
  status: 'success' | 'error';
  durationMs: number;
  metadata: Record<string, unknown>;
  errorMessage: string | null;
  createdAt: string;
}

@Injectable()
export class ScenarioService {
  private readonly logger = new Logger(ScenarioService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly metrics: MetricsService,
    private readonly loki: LokiService,
  ) {}

  async run(dto: RunScenarioDto): Promise<ScenarioResult> {
    const { scenarioType, metadata = {} } = dto;
    const start = Date.now();

    this.metrics.scenarioActive.inc();
    const end = this.metrics.scenarioDurationSeconds.startTimer({ scenario_type: scenarioType });

    await this.loki.info(`Scenario started: ${scenarioType}`, {
      scenarioType,
      metadata,
    });

    let status: 'success' | 'error' = 'success';
    let errorMessage: string | null = null;
    let resultMeta: Record<string, unknown> = { ...metadata };

    try {
      resultMeta = await this.executeScenario(scenarioType, metadata);
    } catch (err: any) {
      status = 'error';
      errorMessage = err?.message ?? 'Unknown error';

      this.metrics.scenarioErrorsTotal.inc({
        scenario_type: scenarioType,
        error_type: err?.constructor?.name ?? 'Error',
      });

      if (process.env.SENTRY_DSN) {
        Sentry.captureException(err, {
          tags: { scenario_type: scenarioType },
          extra: { metadata },
        });
      }

      await this.loki.error(`Scenario failed: ${scenarioType} — ${errorMessage}`, {
        scenarioType,
        error: errorMessage,
        metadata,
      });
    } finally {
      end();
      this.metrics.scenarioActive.dec();
    }

    const durationMs = Date.now() - start;

    this.metrics.scenarioRunsTotal.inc({ scenario_type: scenarioType, status });

    await this.loki.info(`Scenario finished: ${scenarioType}`, {
      scenarioType,
      status,
      durationMs,
    });

    const run = await this.prisma.scenarioRun.create({
      data: {
        scenarioType,
        status,
        durationMs,
        metadata: resultMeta as object,
        errorMessage,
      },
    });

    return {
      id: run.id,
      scenarioType: run.scenarioType,
      status: run.status as 'success' | 'error',
      durationMs: run.durationMs,
      metadata: (run.metadata as Record<string, unknown>) ?? {},
      errorMessage: run.errorMessage,
      createdAt: run.createdAt.toISOString(),
    };
  }

  async list(limit = 50): Promise<ScenarioResult[]> {
    const runs = await this.prisma.scenarioRun.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return runs.map((r) => ({
      id: r.id,
      scenarioType: r.scenarioType,
      status: r.status as 'success' | 'error',
      durationMs: r.durationMs,
      metadata: (r.metadata as Record<string, unknown>) ?? {},
      errorMessage: r.errorMessage,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  // ── Individual scenario implementations ───────────────────────────────────

  private async executeScenario(
    type: ScenarioType,
    metadata: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    switch (type) {
      case ScenarioType.SYSTEM_ERROR:
        return this.runSystemError(metadata);
      case ScenarioType.HIGH_LOAD:
        return this.runHighLoad(metadata);
      case ScenarioType.SLOW_QUERY:
        return this.runSlowQuery(metadata);
      case ScenarioType.PAYMENT_FAILED:
        return this.runPaymentFailed(metadata);
      case ScenarioType.CASCADE_FAILURE:
        return this.runCascadeFailure(metadata);
      default:
        throw new Error(`Unknown scenario: ${type}`);
    }
  }

  /**
   * Throws an unhandled application error.
   * Captured by Sentry; increments error counter.
   */
  private async runSystemError(meta: Record<string, unknown>): Promise<Record<string, unknown>> {
    await this.sleep(50);
    await this.loki.warn('System error scenario triggered — about to throw', {
      scenarioType: ScenarioType.SYSTEM_ERROR,
    });
    throw new Error(`SystemError: critical subsystem failure at ${new Date().toISOString()}`);
  }

  /**
   * Busy-loop to simulate CPU spike.
   * Generates high latency in the duration histogram.
   */
  private async runHighLoad(meta: Record<string, unknown>): Promise<Record<string, unknown>> {
    const duration = 1000 + Math.random() * 2000; // 1–3 s
    await this.loki.info(`High load scenario: spinning for ${Math.round(duration)}ms`, {
      scenarioType: ScenarioType.HIGH_LOAD,
      durationTarget: duration,
    });

    const deadline = Date.now() + duration;
    let iterations = 0;
    while (Date.now() < deadline) {
      Math.sqrt(Math.random() * 1e9);
      iterations++;
      // Yield occasionally to avoid blocking the event loop entirely.
      if (iterations % 100_000 === 0) await this.sleep(0);
    }

    return { iterations, simulatedCpuMs: Math.round(duration) };
  }

  /**
   * Simulates a slow DB query via a sleep + a real Prisma aggregate.
   * Shows up in the P95/P99 duration panels.
   */
  private async runSlowQuery(meta: Record<string, unknown>): Promise<Record<string, unknown>> {
    const delay = 800 + Math.random() * 1500; // 0.8–2.3 s
    await this.loki.info(`Slow query scenario: artificial delay ${Math.round(delay)}ms`, {
      scenarioType: ScenarioType.SLOW_QUERY,
      delayMs: delay,
    });

    await this.sleep(delay);

    const count = await this.prisma.scenarioRun.count();

    return { simulatedDelayMs: Math.round(delay), totalRunsInDb: count };
  }

  /**
   * Logs a payment-level warning; does NOT throw.
   * Demonstrates warn-level observability without Sentry noise.
   */
  private async runPaymentFailed(meta: Record<string, unknown>): Promise<Record<string, unknown>> {
    const txId = `txn_${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    const reason = ['insufficient_funds', 'card_expired', 'fraud_suspected'][
      Math.floor(Math.random() * 3)
    ];

    await this.sleep(100);

    await this.loki.warn(`Payment failed: ${reason}`, {
      scenarioType: ScenarioType.PAYMENT_FAILED,
      transactionId: txId,
      reason,
    });

    // Increment error metrics even though we don't throw (business-level error).
    this.metrics.scenarioErrorsTotal.inc({
      scenario_type: ScenarioType.PAYMENT_FAILED,
      error_type: reason,
    });

    return { transactionId: txId, failureReason: reason };
  }

  /**
   * BONUS SCENARIO — cascade_failure:
   * Triggers system_error twice and slow_query once in rapid succession to
   * simulate cascading failures across subsystems.  Visible in Grafana as a
   * multi-signal burst (error counter spike + latency spike) and in Loki as
   * a multi-line correlated log stream.
   */
  private async runCascadeFailure(meta: Record<string, unknown>): Promise<Record<string, unknown>> {
    const correlationId = `cascade_${Date.now()}`;

    await this.loki.error('CASCADE FAILURE initiated — triggering sub-failures', {
      scenarioType: ScenarioType.CASCADE_FAILURE,
      correlationId,
      subsystems: ['auth', 'payment', 'database'],
    });

    const results: Array<{ subsystem: string; outcome: string }> = [];

    for (const subsystem of ['auth-service', 'payment-gateway', 'cache-layer']) {
      await this.sleep(200 + Math.random() * 300);
      const failed = Math.random() > 0.3;
      const outcome = failed ? 'failed' : 'degraded';

      this.metrics.scenarioErrorsTotal.inc({
        scenario_type: ScenarioType.CASCADE_FAILURE,
        error_type: `${subsystem}_${outcome}`,
      });

      await this.loki.error(`Subsystem ${outcome}: ${subsystem}`, {
        scenarioType: ScenarioType.CASCADE_FAILURE,
        correlationId,
        subsystem,
        outcome,
      });

      results.push({ subsystem, outcome });
    }

    if (process.env.SENTRY_DSN) {
      Sentry.captureException(new Error(`CascadeFailure[${correlationId}]: multi-subsystem outage`), {
        tags: { scenario_type: ScenarioType.CASCADE_FAILURE, correlationId },
        extra: { results },
      });
    }

    return { correlationId, affectedSubsystems: results };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
