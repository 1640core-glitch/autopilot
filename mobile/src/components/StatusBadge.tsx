import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getStatusColor, getStatusBgColor, STATUS_LABELS, STATUS_ICONS } from '../utils/status';
import type { IssueStatus } from '../types/issue';

interface Props {
  status: IssueStatus;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'md' }: Props) {
  const color = getStatusColor(status);
  const bgColor = getStatusBgColor(status);
  const isSmall = size === 'sm';

  return (
    <View style={[styles.badge, { backgroundColor: bgColor, borderColor: color + '33' }, isSmall && styles.badgeSm]}>
      <Text style={[styles.icon, { color }, isSmall && styles.iconSm]}>{STATUS_ICONS[status]}</Text>
      <Text style={[styles.label, { color }, isSmall && styles.labelSm]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeSm: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  icon: {
    fontSize: 12,
  },
  iconSm: {
    fontSize: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  labelSm: {
    fontSize: 10,
  },
});
