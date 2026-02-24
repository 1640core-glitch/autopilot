import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { StatusBadge } from './StatusBadge';
import { formatRelative } from '../utils/date';
import { AGENT_TYPE_ICONS } from '../utils/status';
import type { Issue } from '../types/issue';

interface Props {
  issue: Issue;
  onPress: () => void;
}

export function IssueCard({ issue, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.header}>
        <Text style={styles.id}>#{issue.id}</Text>
        <StatusBadge status={issue.status} size="sm" />
        {issue.agentType && (
          <Text style={styles.agentIcon}>{AGENT_TYPE_ICONS[issue.agentType]}</Text>
        )}
      </View>
      <Text style={styles.title} numberOfLines={2}>{issue.title}</Text>
      <Text style={styles.meta}>{formatRelative(issue.updatedAt)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1e1e2e',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#2e2e3e',
  },
  cardPressed: {
    backgroundColor: '#252538',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  id: {
    color: '#888',
    fontSize: 12,
    fontFamily: 'SpaceMono',
  },
  agentIcon: {
    fontSize: 14,
  },
  title: {
    color: '#e0e0e0',
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 20,
  },
  meta: {
    color: '#666',
    fontSize: 11,
    marginTop: 6,
  },
});
