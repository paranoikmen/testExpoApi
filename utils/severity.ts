import type { SessionSeverityInput, SessionStats } from '@/types/session';

const DEFAULT_STATS: Required<SessionStats> = {
  jsErrors: 0,
  consoleErrors: 0,
  failedRequests: 0,
  pendingRequests: 0,
  p95RequestMs: 0,
  rageClicks: 0,
  deadClicks: 0,
};

function normalizeStats(stats?: SessionStats): Required<SessionStats> {
  return { ...DEFAULT_STATS, ...(stats ?? {}) };
}

/**
 * Severity модель:
 * - монотонность обеспечивается тем, что все коэффициенты >= 0
 * - используем log / sqrt, чтобы большие выбросы по одному счётчику не доминировали
 * - флаг corrupted вносит большой аддитивный вклад
 */
export function computeSeverity(input: SessionSeverityInput): number {
  const stats = normalizeStats(input.stats);
  const corrupted = input.flags?.corrupted ?? false;

  const {
    jsErrors,
    consoleErrors,
    failedRequests,
    pendingRequests,
    rageClicks,
    deadClicks,
  } = stats;

  const wJsErrors = 3;
  const wConsoleErrors = 1.5;
  const wFailedRequests = 2.5;
  const wPendingRequests = 2;
  const wRageClicks = 1.8;
  const wDeadClicks = 1.2;

  const jsPart = wJsErrors * Math.log1p(jsErrors);
  const consolePart = wConsoleErrors * Math.log1p(consoleErrors);
  const failedPart = wFailedRequests * Math.log1p(failedRequests);
  const pendingPart = wPendingRequests * Math.log1p(pendingRequests);

  const ragePart = wRageClicks * Math.sqrt(rageClicks);
  const deadPart = wDeadClicks * Math.sqrt(deadClicks);

  const base = jsPart + consolePart + failedPart + pendingPart + ragePart + deadPart;

  const corruptedBoost = corrupted ? 10 : 0;

  return base + corruptedBoost;
}

