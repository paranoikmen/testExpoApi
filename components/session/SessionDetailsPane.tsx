import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { SessionEvent } from '@/types/session';
import type { SimilarSession } from '@/utils/sessionClustering';

type EventCategory = 'navigation' | 'ui' | 'network' | 'errors' | 'performance' | 'unknown';

type SelectedEvent = {
  event: SessionEvent;
  category: EventCategory;
  isFailedRequest: boolean;
  isPendingRequest: boolean;
};

type Props = {
  selected: SelectedEvent | null;
  showSimilar: boolean;
  similarSessions: SimilarSession[];
};

const SessionDetailsPane: React.FC<Props> = ({ selected, showSimilar, similarSessions }) => {
  return (
    <ScrollView style={styles.rightPane}>
      <ThemedText type="subtitle" style={styles.blockTitle}>
        Детали события
      </ThemedText>
      {selected ? (
        <View style={styles.detailsBox}>
          <ThemedText>ID: {selected.event.eventId}</ThemedText>
          <ThemedText>Время: {new Date(selected.event.ts).toLocaleString()}</ThemedText>
          <ThemedText>Тип: {selected.event.type}</ThemedText>
          <ThemedText>Категория: {selected.category}</ThemedText>
          {selected.isFailedRequest && <ThemedText>Failed request</ThemedText>}
          {selected.isPendingRequest && <ThemedText>Pending request</ThemedText>}
          <ThemedText style={styles.blockTitle}>Raw JSON</ThemedText>
          <ScrollView horizontal style={styles.jsonScroll}>
            <ThemedText selectable numberOfLines={0} style={styles.jsonText}>
              {JSON.stringify(selected.event, null, 2)}
            </ThemedText>
          </ScrollView>
        </View>
      ) : (
        <ThemedText>Выберите событие в таймлайне</ThemedText>
      )}

      {showSimilar && (
        <View>
          <ThemedText type="subtitle" style={styles.blockTitle}>
            Похожие сессии (LCS по типам событий)
          </ThemedText>
          {similarSessions.map((s) => (
            <View key={s.session.id} style={styles.similarBox}>
              <ThemedText>
                {s.session.id} — similarity: {s.similarity.toFixed(2)}
              </ThemedText>
              <ScrollView horizontal style={styles.diffRow}>
                <View style={styles.diffColumn}>
                  <ThemedText type="defaultSemiBold">A</ThemedText>
                  {s.diff.alignedA.map((v, idx) => (
                    <ThemedText key={idx}>{v ?? '∅'}</ThemedText>
                  ))}
                </View>
                <View style={styles.diffColumn}>
                  <ThemedText type="defaultSemiBold">B</ThemedText>
                  {s.diff.alignedB.map((v, idx) => (
                    <ThemedText key={idx}>{v ?? '∅'}</ThemedText>
                  ))}
                </View>
              </ScrollView>
            </View>
          ))}
          {!similarSessions.length && (
            <ThemedText style={styles.blockTitle}>
              Недостаточно кэшированных сессий для сравнения
            </ThemedText>
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  rightPane: {
    flex: 1,
    borderLeftWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  blockTitle: {
    marginHorizontal: 12,
    marginVertical: 8,
  },
  detailsBox: {
    paddingVertical: 8,
    gap: 4,
  },
  jsonScroll: {
    maxHeight: 260,
    marginTop: 4,
  },
  jsonText: {
    fontFamily: 'monospace',
  },
  similarBox: {
    marginHorizontal: 12,
    marginVertical: 8,
    padding: 8,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  diffRow: {
    marginTop: 4,
  },
  diffColumn: {
    marginRight: 16,
  },
});

export default SessionDetailsPane;

