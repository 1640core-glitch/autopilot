import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import { fetchIssues, fetchStatusCounts } from '@/src/api/issues';
import { IssueCard } from '@/src/components/IssueCard';
import { getStatusColor, getStatusBgColor, STATUS_LABELS, STATUS_ICONS } from '@/src/utils/status';
import type { Issue, IssueStatus } from '@/src/types/issue';

const DISPLAY_STATUSES: IssueStatus[] = ['review', 'assigned', 'suspended', 'pending', 'backlog', 'closed'];

export default function DashboardScreen() {
  const router = useRouter();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [reviewIssues, setReviewIssues] = useState<Issue[]>([]);
  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [statusCounts, reviewResult, recentResult] = await Promise.all([
        fetchStatusCounts(),
        fetchIssues({ statuses: ['review'], limit: 10 }),
        fetchIssues({ limit: 5 }),
      ]);
      setCounts(statusCounts);
      setReviewIssues(reviewResult.issues);
      setRecentIssues(recentResult.issues);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable onPress={load} style={styles.retryBtn}>
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7c5bf5" />}
    >
      <Text style={styles.sectionTitle}>Status Overview</Text>
      <View style={styles.countGrid}>
        {DISPLAY_STATUSES.map((status) => (
          <Pressable
            key={status}
            style={[styles.countCard, { backgroundColor: getStatusBgColor(status), borderColor: getStatusColor(status) + '33' }]}
            onPress={() => router.push({ pathname: '/(tabs)/issues', params: { filter: status } })}
          >
            <Text style={[styles.countIcon, { color: getStatusColor(status) }]}>{STATUS_ICONS[status]}</Text>
            <Text style={[styles.countNumber, { color: getStatusColor(status) }]}>{counts[status] || 0}</Text>
            <Text style={styles.countLabel}>{STATUS_LABELS[status]}</Text>
          </Pressable>
        ))}
      </View>

      {reviewIssues.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Review Waiting</Text>
          {reviewIssues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              onPress={() => router.push(`/issue/${issue.id}`)}
            />
          ))}
        </>
      )}

      <Text style={styles.sectionTitle}>Recent Activity</Text>
      {recentIssues.map((issue) => (
        <IssueCard
          key={issue.id}
          issue={issue}
          onPress={() => router.push(`/issue/${issue.id}`)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f0f1a',
  },
  errorText: {
    color: '#f87171',
    fontSize: 14,
    marginBottom: 12,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  retryBtn: {
    backgroundColor: '#7c5bf5',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: '#fff',
    fontWeight: '600',
  },
  sectionTitle: {
    color: '#888',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 8,
  },
  countGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  countCard: {
    width: '31%',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  countIcon: {
    fontSize: 18,
    marginBottom: 4,
  },
  countNumber: {
    fontSize: 24,
    fontWeight: '700',
  },
  countLabel: {
    color: '#888',
    fontSize: 11,
    marginTop: 2,
  },
});
