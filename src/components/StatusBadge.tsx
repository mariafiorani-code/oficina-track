import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { VehicleStatus, STATUS_LABELS, STATUS_COLORS, STATUS_ICONS } from '../types';
import { spacing, borderRadius } from '../theme/colors';

interface StatusBadgeProps {
  status: VehicleStatus;
  size?: 'small' | 'medium';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'medium' }) => {
  const isSmall = size === 'small';

  return (
    <View 
      style={[
        styles.badge, 
        { backgroundColor: STATUS_COLORS[status] || '#2563EB' },
        isSmall && styles.badgeSmall
      ]}
    >
      <Text style={[styles.text, isSmall && styles.textSmall]}>
        {STATUS_ICONS[status]} {STATUS_LABELS[status] || status}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  badgeSmall: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  textSmall: {
    fontSize: 11,
  },
});
