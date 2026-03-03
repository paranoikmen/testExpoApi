import type { SessionDetails } from '@/types/session';

const cache = new Map<string, SessionDetails>();

export function saveSessionDetails(details: SessionDetails) {
  cache.set(details.id, details);
}

export function getSessionDetails(id: string): SessionDetails | undefined {
  return cache.get(id);
}

export function getAllCachedSessions(): SessionDetails[] {
  return Array.from(cache.values());
}

