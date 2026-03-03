export type SessionStats = {
  jsErrors?: number;
  consoleErrors?: number;
  failedRequests?: number;
  pendingRequests?: number;
  p95RequestMs?: number;
  rageClicks?: number;
  deadClicks?: number;
};

export type SessionFlags = {
  corrupted?: boolean;
};

export type SessionListItem = {
  id: string;
  startedAt: number;
  durationMs: number;
  entryUrl: string;
  lastRoute: string;
  eventCount: number;
  stats?: SessionStats;
  flags?: SessionFlags;
};

export type SessionListResponse = {
  page: number;
  limit: number;
  total: number;
  items: SessionListItem[];
};

export type SessionUser = {
  id?: string;
  locale?: string;
};

export type SessionDevice = {
  ua?: string;
  viewport?: string;
  os?: string;
};

export type SessionEvent = {
  eventId: string;
  ts: number;
  type: string;
  data?: Record<string, unknown>;
};

export type SessionDetails = {
  id: string;
  startedAt: number;
  endedAt?: number;
  user?: SessionUser;
  device?: SessionDevice;
  events: SessionEvent[];
};

export type SessionSeverityInput = {
  stats?: SessionStats;
  flags?: SessionFlags;
};

