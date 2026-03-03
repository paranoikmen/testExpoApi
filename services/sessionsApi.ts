import { buildUrl } from '@/constants/api';
import type { SessionDetails, SessionListResponse } from '@/types/session';

export async function fetchSessions(page: number, limit: number): Promise<SessionListResponse> {
  const url = buildUrl('/session/list', { page, limit });

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch sessions: ${res.status}`);
  }

  const data = (await res.json()) as SessionListResponse;
  return data;
}

export async function fetchSessionDetails(id: string): Promise<SessionDetails> {
  const url = buildUrl(`/session/${id}`);

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch session ${id}: ${res.status}`);
  }

  const data = (await res.json()) as SessionDetails;
  return data;
}

