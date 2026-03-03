import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { Button, Chip, TextInput as PaperTextInput, useTheme } from 'react-native-paper';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { fetchSessions } from '@/services/sessionsApi';
import type { SessionListItem } from '@/types/session';
import { computeSeverity } from '@/utils/severity';

type SeveritySort = 'startedAtDesc' | 'startedAtAsc' | 'severityDesc' | 'severityAsc';

type FilterState = {
  jsErrors: boolean;
  failedRequests: boolean;
  pendingRequests: boolean;
  rageClicks: boolean;
  deadClicks: boolean;
  corrupted: boolean;
  routeQuery: string;
};

const PAGE_LIMIT = 50;

const initialFilters: FilterState = {
  jsErrors: false,
  failedRequests: false,
  pendingRequests: false,
  rageClicks: false,
  deadClicks: false,
  corrupted: false,
  routeQuery: '',
};

export default function SessionsListScreen() {
  const theme = useTheme();
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<SessionListItem[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [sort, setSort] = useState<SeveritySort>('severityDesc');
  const hasLoadedInitially = useRef(false);

  const canLoadMore = total == null || items.length < total;

  const loadPage = useCallback(
    async (nextPage: number) => {
      if (loading) return;
      if (!canLoadMore && nextPage !== 1) return;
      try {
        setLoading(true);
        setError(null);
        const data = await fetchSessions(nextPage, PAGE_LIMIT);
        setTotal(data.total ?? data.items.length);
        if (nextPage === 1) {
          setItems(data.items);
        } else {
          setItems((prev) => [...prev, ...data.items]);
        }
        setPage(nextPage);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [loading, canLoadMore],
  );

  useEffect(() => {
    if (hasLoadedInitially.current) return;
    hasLoadedInitially.current = true;
    loadPage(1);
  }, [loadPage]);

  const toggleFilter = (key: keyof FilterState) => {
    setFilters((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filteredAndSorted = useMemo(() => {
    const filtered = items.filter((item) => {
      const stats = item.stats ?? {};
      if (filters.jsErrors && !(stats.jsErrors && stats.jsErrors > 0)) return false;
      if (filters.failedRequests && !(stats.failedRequests && stats.failedRequests > 0)) return false;
      if (filters.pendingRequests && !(stats.pendingRequests && stats.pendingRequests > 0))
        return false;
      if (filters.rageClicks && !(stats.rageClicks && stats.rageClicks > 0)) return false;
      if (filters.deadClicks && !(stats.deadClicks && stats.deadClicks > 0)) return false;
      if (filters.corrupted && !item.flags?.corrupted) return false;

      if (filters.routeQuery) {
        const q = filters.routeQuery;
        let regex: RegExp | null = null;
        try {
          regex = new RegExp(q, 'i');
        } catch {
          // если невалидный regex — используем подстроку
        }
        const entry = item.entryUrl ?? '';
        const last = item.lastRoute ?? '';
        if (regex) {
          if (!regex.test(entry) && !regex.test(last)) return false;
        } else {
          const qLower = q.toLowerCase();
          if (!entry.toLowerCase().includes(qLower) && !last.toLowerCase().includes(qLower)) {
            return false;
          }
        }
      }

      return true;
    });

    const withSeverity = filtered.map((it) => ({
      item: it,
      severity: computeSeverity({ stats: it.stats, flags: it.flags }),
    }));

    withSeverity.sort((a, b) => {
      if (sort === 'startedAtAsc') {
        return a.item.startedAt - b.item.startedAt;
      }
      if (sort === 'startedAtDesc') {
        return b.item.startedAt - a.item.startedAt;
      }
      if (sort === 'severityAsc') {
        return a.severity - b.severity;
      }
      return b.severity - a.severity;
    });

    return withSeverity.map((x) => x.item);
  }, [filters, items, sort]);

  const renderFooter = () => {
    if (loading && items.length === 0) {
      return null;
    }
    if (!canLoadMore) {
      return (
        <ThemedView style={styles.footer}>
          <ThemedText>Все данные загружены</ThemedText>
        </ThemedView>
      );
    }
    return (
      <ThemedView style={styles.footer}>
        {loading ? (
          <ActivityIndicator />
        ) : (
          <Button mode="contained-tonal" onPress={() => loadPage(page + 1)}>
            Загрузить ещё
          </Button>
        )}
      </ThemedView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>
        Сессии
      </ThemedText>

        <View style={styles.filtersContainer}>
          <View style={styles.filterRow}>
            <FilterChip
              label="jsErrors > 0"
              active={filters.jsErrors}
              onPress={() => toggleFilter('jsErrors')}
            />
            <FilterChip
              label="failed > 0"
              active={filters.failedRequests}
              onPress={() => toggleFilter('failedRequests')}
            />
            <FilterChip
              label="pending > 0"
              active={filters.pendingRequests}
              onPress={() => toggleFilter('pendingRequests')}
            />
          </View>
          <View style={styles.filterRow}>
            <FilterChip
              label="rage > 0"
              active={filters.rageClicks}
              onPress={() => toggleFilter('rageClicks')}
            />
            <FilterChip
              label="dead > 0"
              active={filters.deadClicks}
              onPress={() => toggleFilter('deadClicks')}
            />
            <FilterChip
              label="corrupted"
              active={filters.corrupted}
              onPress={() => toggleFilter('corrupted')}
            />
          </View>
          <PaperTextInput
            mode="outlined"
            placeholder="entry / last route (substring или regex)"
            value={filters.routeQuery}
            onChangeText={(text) => setFilters((prev) => ({ ...prev, routeQuery: text }))}
            style={styles.searchInput}
          />
          <View style={styles.filterRow}>
            <SortChip
              label="start desc"
              active={sort === 'startedAtDesc'}
              onPress={() => setSort('startedAtDesc')}
            />
            <SortChip
              label="start asc"
              active={sort === 'startedAtAsc'}
              onPress={() => setSort('startedAtAsc')}
            />
            <SortChip
              label="severity desc"
              active={sort === 'severityDesc'}
              onPress={() => setSort('severityDesc')}
            />
            <SortChip
              label="severity asc"
              active={sort === 'severityAsc'}
              onPress={() => setSort('severityAsc')}
            />
          </View>
        </View>

      {error ? (
        <ThemedView style={styles.errorBox}>
          <ThemedText>Ошибка загрузки: {error}</ThemedText>
        </ThemedView>
      ) : null}

      {loading && !items.length ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={filteredAndSorted}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <SessionCard session={item} />}
          contentContainerStyle={styles.listContent}
          ListFooterComponent={renderFooter}
        />
      )}
    </ThemedView>
  );
}

type ChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

const FilterChip: React.FC<ChipProps> = ({ label, active, onPress }) => (
  <Chip
    mode="outlined"
    selected={active}
    onPress={onPress}
    style={styles.chip}
    selectedColor={active ? undefined : undefined}>
    {label}
  </Chip>
);

const SortChip: React.FC<ChipProps> = FilterChip;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 16,
  },
  title: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  filtersContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  searchInput: {
    marginTop: 4,
  },
  chip: {
    borderRadius: 16,
  },
  listContent: {
    paddingBottom: 24,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  errorBox: {
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 8,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
});

