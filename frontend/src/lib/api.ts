import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

export type ScenarioType =
  | 'system_error'
  | 'high_load'
  | 'slow_query'
  | 'payment_failed'
  | 'cascade_failure';

export interface RunScenarioPayload {
  scenarioType: ScenarioType;
  metadata?: Record<string, unknown>;
}

export interface ScenarioRun {
  id: string;
  scenarioType: string;
  status: 'success' | 'error';
  durationMs: number;
  metadata: Record<string, unknown>;
  errorMessage: string | null;
  createdAt: string;
}

export async function runScenario(payload: RunScenarioPayload): Promise<ScenarioRun> {
  const { data } = await apiClient.post<ScenarioRun>('/api/scenarios', payload);
  return data;
}

export async function listScenarios(limit = 50): Promise<ScenarioRun[]> {
  const { data } = await apiClient.get<ScenarioRun[]>(`/api/scenarios?limit=${limit}`);
  return data;
}
