import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  Pressable,
  TextInput,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { fetchIssues } from '@/src/api/issues';
import { IssueCard } from '@/src/components/IssueCard';
import { getStatusColor, getStatusBgColor, STATUS_LABELS } from '@/src/utils/status';
import type { Issue, IssueStatus } from '@/src/types/issue';

const ALL_STATUSES: IssueStatus[] = ['review', 'assigned', 'suspended', 'pending', 'backlog', 'closed'];

export default function IssuesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: string }>();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [total, setTotal] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<IssueStatus | null>(
    (params.filter as IssueStatus) || null
  );

  const load = useCallback(async () => {
    try {
      const result = await fetchIssues({
        limit: 50,
        search: search || undefined,
        statuses: activeFilter ? [activeFilter] : undefined,
      });
      setIssues(result.issues);
      setTotal(result.total);
    } catch {
      // handled by empty list
    } finally {
      setLoading(false);
    }
  }, [search, activeFilter]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const toggleFilter = (status: IssueStatus) => {
    setActiveFilter((prev) => (prev === status ? null : status));
  };

  const renderItem = ({ item }: { item: Issue }) => (
    <IssueCard
      issue={item}
      onPress={() => router.push(`/issue/${item.id}`)}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search issues..."
          placeholderTextColor="#555"
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
        <Text style={styles.totalText}>{total} issues</Text>
      </View>

      <FlatList
        horizontal
        data={ALL_STATUSES}
        keyExtractor={(item) => item}
        renderItem={({ item: status }) => (
          <Pressable
            onPress={() => toggleFilter(status)}
            style={[
              styles.chip,
              activeFilter === status
                ? { backgroundColor: getStatusBgColor(status), borderColor: getStatusColor(status) }
                : {},
            ]}
          >
            <Text
              style={[
                styles.chipText,
                activeFilter === status ? { color: getStatusColor(status) } : {},
              ]}
            >
              {STATUS_LABELS[status]}
            </Text>
          </Pressable>
        )}
        style={styles.chipList}
        contentContainerStyle={styles.chipContent}
        showsHorizontalScrollIndicator={false}
      />

      <FlatList
        data={issues}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7c5bf5" />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No issues found</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f1a',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#1e1e2e',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: '#e0e0e0',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  totalText: {
    color: '#666',
    fontSize: 12,
  },
  chipList: {
    maxHeight: 44,
  },
  chipContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2e2e3e',
    backgroundColor: '#1e1e2e',
  },
  chipText: {
    color: '#888',
    fontSize: 13,
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
    paddingTop: 12,
  },
  empty: {
    alignItems: 'center',
    paddingTop: 40,
  },
  emptyText: {
    color: '#555',
    fontSize: 14,
  },
});
