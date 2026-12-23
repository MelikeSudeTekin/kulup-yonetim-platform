export const AUDIT_LOG_RETENTION_DAYS = 730;

export type MetricName =
  | "auth_login_failed"
  | "rate_limit_triggered"
  | "event_conflict_blocked"
  | "api_5xx_error";

export const ALERT_THRESHOLDS: Record<MetricName, number> = {
  auth_login_failed: 20,
  rate_limit_triggered: 15,
  event_conflict_blocked: 10,
  api_5xx_error: 5,
};

const counters: Record<MetricName, number> = {
  auth_login_failed: 0,
  rate_limit_triggered: 0,
  event_conflict_blocked: 0,
  api_5xx_error: 0,
};

export function recordMetric(name: MetricName, delta = 1): void {
  counters[name] = (counters[name] ?? 0) + delta;
}

export function resetMetrics(): void {
  for (const key of Object.keys(counters) as MetricName[]) {
    counters[key] = 0;
  }
}

export interface AlertEvaluation {
  metric: MetricName;
  count: number;
  threshold: number;
  triggered: boolean;
}

export function getOperationalMetricsSnapshot(): {
  counters: Record<MetricName, number>;
  alerts: AlertEvaluation[];
} {
  const alerts: AlertEvaluation[] = (
    Object.keys(ALERT_THRESHOLDS) as MetricName[]
  ).map((metric) => ({
    metric,
    count: counters[metric],
    threshold: ALERT_THRESHOLDS[metric],
    triggered: counters[metric] >= ALERT_THRESHOLDS[metric],
  }));

  return {
    counters: { ...counters },
    alerts,
  };
}
