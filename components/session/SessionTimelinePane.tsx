import React, { type Dispatch, type SetStateAction } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { SessionEvent } from '@/types/session';

type EventCategory = 'navigation' | 'ui' | 'network' | 'errors' | 'performance' | 'unknown';

type CategoryFilterState = Record<EventCategory, boolean>;

type TimelineEvent = {
  event: SessionEvent;
  category: EventCategory;
  index: number;
  isFailedRequest: boolean;
  isPendingRequest: boolean;
};

type Props = {
  filters: CategoryFilterState;
  setFilters: Dispatch<SetStateAction<CategoryFilterState>>;
  visibleEvents: TimelineEvent[];
  selectedIndex: number | null;
  setSelectedIndex: (index: number) => void;
  anyErrors: boolean;
  anyFailed: boolean;
  anyPending: boolean;
  showSimilar: boolean;
  setShowSimilar: Dispatch<SetStateAction<boolean>>;
  goToNextError: () => void;
  goToNextFailedRequest: () => void;
  goToNextPendingRequest: () => void;
};

const SessionTimelinePane: React.FC<Props> = ({
  filters,
  setFilters,
  visibleEvents,
  selectedIndex,
  setSelectedIndex,
  anyErrors,
  anyFailed,
  anyPending,
  showSimilar,
  setShowSimilar,
  goToNextError,
  goToNextFailedRequest,
  goToNextPendingRequest,
}) => {
  return (
    <ScrollView style={styles.leftPane}>
      <ThemedText type="subtitle" style={styles.blockTitle}>
        Фильтры дорожек
      </ThemedText>
      <View style={styles.chipsRow}>
        <CategoryChip
          label="Navigation"
          active={filters.navigation}
          onPress={() => setFilters((f) => ({ ...f, navigation: !f.navigation }))}
        />
        <CategoryChip
          label="UI"
          active={filters.ui}
          onPress={() => setFilters((f) => ({ ...f, ui: !f.ui }))}
        />
        <CategoryChip
          label="Network"
          active={filters.network}
          onPress={() => setFilters((f) => ({ ...f, network: !f.network }))}
        />
        <CategoryChip
          label="Errors"
          active={filters.errors}
          onPress={() => setFilters((f) => ({ ...f, errors: !f.errors }))}
        />
        <CategoryChip
          label="Perf"
          active={filters.performance}
          onPress={() =>
            setFilters((f) => ({
              ...f,
              performance: !f.performance,
            }))
          }
        />
        <CategoryChip
          label="Unknown"
          active={filters.unknown}
          onPress={() => setFilters((f) => ({ ...f, unknown: !f.unknown }))}
        />
      </View>

      <ThemedText type="subtitle" style={styles.blockTitle}>
        Перейти к следующему
      </ThemedText>
      <View style={styles.chipsRow}>
        <NavButton
          label="Ошибка"
          onPress={goToNextError}
          disabled={!anyErrors}
          emptyMessage="Ошибок нет в текущем представлении"
        />
        <NavButton
          label="Failed request"
          onPress={goToNextFailedRequest}
          disabled={!anyFailed}
          emptyMessage="Нет failed запросов в текущем представлении"
        />
        <NavButton
          label="Pending request"
          onPress={goToNextPendingRequest}
          disabled={!anyPending}
          emptyMessage="Нет pending запросов в текущем представлении"
        />
      </View>

      <ThemedText type="subtitle" style={styles.blockTitle}>
        Таймлайн
      </ThemedText>

      <TouchableOpacity style={styles.similarToggle} onPress={() => setShowSimilar((v) => !v)}>
        <ThemedText>
          {showSimilar
            ? 'Скрыть похожие сессии'
            : 'Показать похожие сессии (по последовательности типов событий)'}
        </ThemedText>
      </TouchableOpacity>

      {visibleEvents.map((c) => (
        <TouchableOpacity
          key={c.event.eventId}
          style={[styles.eventRow, selectedIndex === c.index && styles.eventRowSelected]}
          onPress={() => setSelectedIndex(c.index)}>
          <ThemedText style={styles.eventTs}>{new Date(c.event.ts).toLocaleTimeString()}</ThemedText>
          <ThemedText style={styles.eventType}>{c.event.type}</ThemedText>
          {c.isFailedRequest ? <ThemedText style={styles.badgeFailed}>FAILED</ThemedText> : null}
          {c.isPendingRequest ? <ThemedText style={styles.badgePending}>PENDING</ThemedText> : null}
          {c.category === 'errors' ? <ThemedText style={styles.badgeError}>ERROR</ThemedText> : null}
        </TouchableOpacity>
      ))}

      {!visibleEvents.length && (
        <ThemedText style={styles.blockTitle}>
          Нет событий для текущего набора фильтров
        </ThemedText>
      )}
    </ScrollView>
  );
};

type CategoryChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

const CategoryChip: React.FC<CategoryChipProps> = ({ label, active, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    style={[styles.chip, active && styles.chipActive]}
    accessibilityRole="button">
    <ThemedText>{label}</ThemedText>
  </TouchableOpacity>
);

type NavButtonProps = {
  label: string;
  onPress: () => void;
  disabled: boolean;
  emptyMessage: string;
};

const NavButton: React.FC<NavButtonProps> = ({ label, onPress, disabled, emptyMessage }) => {
  const handlePress = () => {
    if (disabled) {
      // eslint-disable-next-line no-alert
      alert(emptyMessage);
      return;
    }
    onPress();
  };
  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[styles.chip, disabled && styles.chipDisabled]}
      accessibilityRole="button">
      <ThemedText>{label}</ThemedText>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  leftPane: {
    flex: 1,
  },
  blockTitle: {
    marginHorizontal: 12,
    marginVertical: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 4,
  },
  chipActive: {
    backgroundColor: '#ddd',
  },
  chipDisabled: {
    opacity: 0.5,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  eventRowSelected: {
    backgroundColor: '#eef',
  },
  eventTs: {
    width: 80,
  },
  eventType: {
    flex: 1,
  },
  badgeError: {
    color: 'red',
    fontWeight: '600',
  },
  badgeFailed: {
    color: 'red',
    fontWeight: '600',
  },
  badgePending: {
    color: 'orange',
    fontWeight: '600',
  },
  similarToggle: {
    marginHorizontal: 12,
    marginBottom: 8,
  },
});

export default SessionTimelinePane;

