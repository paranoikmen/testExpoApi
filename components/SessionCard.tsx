import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';
import { Card, Chip } from 'react-native-paper';

import { ThemedText } from '@/components/themed-text';
import type { SessionListItem } from '@/types/session';
import { computeSeverity } from '@/utils/severity';

type Props = {
  session: SessionListItem;
};

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

function formatDate(ts: number): string {
  const date = new Date(ts);
  return date.toLocaleString();
}

export const SessionCard: React.FC<Props> = ({ session }) => {
  const severity = useMemo(
    () => computeSeverity({ stats: session.stats, flags: session.flags }),
    [session.stats, session.flags],
  );

  return (
    <Link href={`/session/${session.id}`} asChild>
      <Card mode="elevated" style={styles.card}>
        <Card.Content>
          <View style={styles.headerRow}>
            <ThemedText type="defaultSemiBold" numberOfLines={1}>
              {session.id}
            </ThemedText>
            {session.flags?.corrupted ? (
              <Chip compact mode="flat" style={styles.corruptedChip}>
                CORRUPTED
              </Chip>
            ) : null}
          </View>
          <ThemedText>{formatDate(session.startedAt)}</ThemedText>
          <ThemedText>{formatDuration(session.durationMs)}</ThemedText>
          <View style={styles.routesRow}>
            <ThemedText numberOfLines={1}>entry: {session.entryUrl}</ThemedText>
            <ThemedText numberOfLines={1}>last: {session.lastRoute}</ThemedText>
          </View>
          <View style={styles.statsRow}>
            <ThemedText>events: {session.eventCount}</ThemedText>
            {session.stats?.jsErrors ? (
              <ThemedText>jsErr: {session.stats.jsErrors}</ThemedText>
            ) : null}
            {session.stats?.failedRequests ? (
              <ThemedText>failed: {session.stats.failedRequests}</ThemedText>
            ) : null}
            {session.stats?.pendingRequests ? (
              <ThemedText>pending: {session.stats.pendingRequests}</ThemedText>
            ) : null}
            {session.stats?.rageClicks ? (
              <ThemedText>rage: {session.stats.rageClicks}</ThemedText>
            ) : null}
          </View>
          <View style={styles.footerRow}>
            <Chip compact mode="outlined">
              severity: {severity.toFixed(2)}
            </Chip>
          </View>
        </Card.Content>
      </Card>
    </Link>
  );
};

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routesRow: {
    marginTop: 4,
    gap: 2,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  corruptedChip: {
    marginLeft: 8,
  },
});

