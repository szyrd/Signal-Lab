import { Injectable, OnModuleInit } from '@nestjs/common';
import * as client from 'prom-client';

@Injectable()
export class MetricsService implements OnModuleInit {
  readonly registry: client.Registry;

  /** Total scenario executions, labelled by type and outcome. */
  readonly scenarioRunsTotal: client.Counter<string>;

  /** Execution latency histogram per scenario type. */
  readonly scenarioDurationSeconds: client.Histogram<string>;

  /** Errors broken out by scenario type and error kind. */
  readonly scenarioErrorsTotal: client.Counter<string>;

  /** Gauge for concurrently running scenarios (useful for load scenarios). */
  readonly scenarioActive: client.Gauge<string>;

  constructor() {
    this.registry = new client.Registry();
    client.collectDefaultMetrics({ register: this.registry, prefix: 'signal_lab_node_' });

    this.scenarioRunsTotal = new client.Counter({
      name: 'signal_lab_scenario_runs_total',
      help: 'Total number of scenario executions',
      labelNames: ['scenario_type', 'status'],
      registers: [this.registry],
    });

    this.scenarioDurationSeconds = new client.Histogram({
      name: 'signal_lab_scenario_duration_seconds',
      help: 'Scenario execution duration in seconds',
      labelNames: ['scenario_type'],
      buckets: [0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
      registers: [this.registry],
    });

    this.scenarioErrorsTotal = new client.Counter({
      name: 'signal_lab_scenario_errors_total',
      help: 'Total number of scenario-level errors',
      labelNames: ['scenario_type', 'error_type'],
      registers: [this.registry],
    });

    this.scenarioActive = new client.Gauge({
      name: 'signal_lab_scenario_active',
      help: 'Number of scenarios currently executing',
      registers: [this.registry],
    });
  }

  onModuleInit() {
    // Pre-initialise counters at zero so Grafana shows a line from start.
    const types = ['system_error', 'high_load', 'slow_query', 'payment_failed', 'cascade_failure'];
    for (const t of types) {
      this.scenarioRunsTotal.inc({ scenario_type: t, status: 'success' }, 0);
      this.scenarioRunsTotal.inc({ scenario_type: t, status: 'error' }, 0);
      this.scenarioErrorsTotal.inc({ scenario_type: t, error_type: 'exception' }, 0);
    }
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  getContentType(): string {
    return this.registry.contentType;
  }
}
