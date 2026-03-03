import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import SessionDetailsPane from '../../components/session/SessionDetailsPane';
import SessionTimelinePane from '../../components/session/SessionTimelinePane';
import { fetchSessionDetails } from '@/services/sessionsApi';
import type { SessionDetails, SessionEvent } from '@/types/session';
import { getAllCachedSessions, saveSessionDetails } from '@/store/sessionDetailsCache';
import { findSimilarSessions } from '@/utils/sessionClustering';

type EventCategory = 'navigation' | 'ui' | 'network' | 'errors' | 'performance' | 'unknown';

type CategorizedEvent = {
  event: SessionEvent;
  category: EventCategory;
  index: number;
  isFailedRequest: boolean;
  isPendingRequest: boolean;
};

type CategoryFilterState = Record<EventCategory, boolean>;

const initialCategoryFilters: CategoryFilterState = {
  navigation: true,
  ui: true,
  network: true,
  errors: true,
  performance: true,
  unknown: true,
};

function getCategory(type: string): EventCategory {
  if (type.startsWith('nav.')) return 'navigation';
  if (type.startsWith('ui.')) return 'ui';
  if (type.startsWith('net.')) return 'network';
  if (type.startsWith('error.') || type.startsWith('console.')) return 'errors';
  if (type.startsWith('perf.')) return 'performance';
  return 'unknown';
}

function buildNetworkFlags(events: SessionEvent[]): Pick<
  CategorizedEvent,
  'isFailedRequest' | 'isPendingRequest'
>[] {
  const byRequestId = new Map<
    string,
    { hasRequest: boolean; hasEnd: boolean; isFailed: boolean }
  >();

  const flags: Pick<CategorizedEvent, 'isFailedRequest' | 'isPendingRequest'>[] = [];

  for (const ev of events) {
    const data = (ev.data ?? {}) as { requestId?: string; status?: number };
    const requestId = data.requestId;
    const status = data.status;
    const type = ev.type;

    let isFailed = false;
    let isPending = false;

    if (requestId) {
      let entry = byRequestId.get(requestId);
      if (!entry) {
        entry = { hasRequest: false, hasEnd: false, isFailed: false };
        byRequestId.set(requestId, entry);
      }

      if (type.startsWith('net.request')) {
        entry.hasRequest = true;
      }
      if (type.startsWith('net.response') || type.startsWith('net.error') || type.startsWith('net.abort')) {
        entry.hasEnd = true;
      }
      if (type.startsWith('net.error') || (typeof status === 'number' && status >= 400)) {
        entry.isFailed = true;
      }

      isFailed = entry.isFailed;
      isPending = entry.hasRequest && !entry.hasEnd;
    } else {
      if (type.startsWith('net.error') || (typeof status === 'number' && status >= 400)) {
        isFailed = true;
      }
    }

    flags.push({ isFailedRequest: isFailed, isPendingRequest: isPending });
  }

  return flags;
}

function categorizeEvents(events: SessionEvent[]): CategorizedEvent[] {
  const networkFlags = buildNetworkFlags(events);

  return events
    .map((event, index) => ({
      event,
      index,
      category: getCategory(event.type),
      isFailedRequest: networkFlags[index].isFailedRequest,
      isPendingRequest: networkFlags[index].isPendingRequest,
    }))
    .sort((a, b) => {
      if (a.event.ts === b.event.ts) {
        return a.index - b.index;
      }
      return a.event.ts - b.event.ts;
    });
}

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [details, setDetails] = useState<SessionDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CategoryFilterState>(initialCategoryFilters);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showSimilar, setShowSimilar] = useState(false);
  const hasLoadedInitially = useRef(false);

  useEffect(() => {
    if (hasLoadedInitially.current || !id) return;
    hasLoadedInitially.current = true;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchSessionDetails(id);
        setDetails(data);
        saveSessionDetails(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  const categorized = useMemo(
    () => (details ? categorizeEvents(details.events ?? []) : []),
    [details],
  );

  const visibleEvents = useMemo(
    () => categorized.filter((c) => filters[c.category]),
    [categorized, filters],
  );

  const selectNextByPredicate = (predicate: (c: CategorizedEvent) => boolean) => {
    if (!visibleEvents.length) return;
    const currentIdx =
      selectedIndex == null
        ? -1
        : visibleEvents.findIndex((c) => c.index === selectedIndex);
    const start = currentIdx < 0 ? 0 : currentIdx + 1;
    const found = visibleEvents.slice(start).find(predicate);
    if (found) {
      setSelectedIndex(found.index);
    }
  };

  const goToNextError = () => {
    selectNextByPredicate(
      (c) => c.category === 'errors' || c.isFailedRequest,
    );
  };

  const goToNextFailedRequest = () => {
    selectNextByPredicate((c) => c.isFailedRequest);
  };

  const goToNextPendingRequest = () => {
    selectNextByPredicate((c) => c.isPendingRequest);
  };

  const selected = useMemo(
    () =>
      selectedIndex == null
        ? null
        : categorized.find((c) => c.index === selectedIndex) ?? null,
    [categorized, selectedIndex],
  );

  const anyErrors = visibleEvents.some(
    (c) => c.category === 'errors' || c.isFailedRequest,
  );
  const anyFailed = visibleEvents.some((c) => c.isFailedRequest);
  const anyPending = visibleEvents.some((c) => c.isPendingRequest);

  const similarSessions = useMemo(
    () =>
      details && showSimilar
        ? findSimilarSessions(details, getAllCachedSessions())
        : [],
    [details, showSimilar],
  );

  return (
    <ThemedView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ThemedText>{'< Назад'}</ThemedText>
        </TouchableOpacity>
        <ThemedText type="title" numberOfLines={1} style={styles.headerTitle}>
          Сессия {id}
        </ThemedText>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <ThemedText>Ошибка загрузки: {error}</ThemedText>
        </View>
      ) : !details ? (
        <View style={styles.center}>
          <ThemedText>Нет данных о сессии</ThemedText>
        </View>
      ) : (
        <View style={styles.content}>
          <SessionTimelinePane
            filters={filters}
            setFilters={setFilters}
            visibleEvents={visibleEvents}
            selectedIndex={selectedIndex}
            setSelectedIndex={setSelectedIndex}
            anyErrors={anyErrors}
            anyFailed={anyFailed}
            anyPending={anyPending}
            showSimilar={showSimilar}
            setShowSimilar={setShowSimilar}
            goToNextError={goToNextError}
            goToNextFailedRequest={goToNextFailedRequest}
            goToNextPendingRequest={goToNextPendingRequest}
          />
          <SessionDetailsPane
            selected={selected}
            showSimilar={showSimilar}
            similarSessions={similarSessions}
          />
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  headerTitle: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
  },
});

