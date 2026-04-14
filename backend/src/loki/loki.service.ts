import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export interface LogEntry {
  level: LogLevel;
  message: string;
  scenarioType?: string;
  [key: string]: unknown;
}

/**
 * Thin wrapper around Loki's HTTP push API.
 * Sends structured JSON lines so Grafana's LogQL `| json` parser works out of the box.
 * Falls back to console if Loki is unreachable — no crash in dev without infra.
 */
@Injectable()
export class LokiService {
  private readonly logger = new Logger(LokiService.name);
  private readonly lokiUrl: string;

  constructor() {
    this.lokiUrl = process.env.LOKI_URL ?? 'http://localhost:3100';
  }

  async log(entry: LogEntry): Promise<void> {
    const payload = {
      streams: [
        {
          stream: {
            app: 'signal-lab',
            level: entry.level,
            ...(entry.scenarioType ? { scenario_type: entry.scenarioType } : {}),
          },
          values: [
            [
              // Loki timestamp in nanoseconds
              (Date.now() * 1_000_000).toString(),
              JSON.stringify({ ...entry, timestamp: new Date().toISOString() }),
            ],
          ],
        },
      ],
    };

    try {
      await axios.post(`${this.lokiUrl}/loki/api/v1/push`, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 3000,
      });
    } catch (err: any) {
      // Log locally but never throw — Loki being down should not break scenarios.
      this.logger.warn(`[Loki] Push failed: ${err?.message}`);
    }
  }

  info(message: string, extras: Partial<LogEntry> = {}) {
    return this.log({ level: 'info', message, ...extras });
  }

  warn(message: string, extras: Partial<LogEntry> = {}) {
    return this.log({ level: 'warn', message, ...extras });
  }

  error(message: string, extras: Partial<LogEntry> = {}) {
    return this.log({ level: 'error', message, ...extras });
  }
}
