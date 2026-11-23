import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius } from '../theme/colors';
import { Vehicle } from '../types';
import { StatusBadge } from './StatusBadge';

interface VehicleCardProps {
  vehicle: Vehicle;
  onPress: () => void;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({ vehicle, onPress }) => {
  const formattedDate = new Date(vehicle.entryDate).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <TouchableOpacity 
      style={styles.card} 
      onPress={onPress}
      activeOpacity={0.88}
    >
      <View style={styles.header}>
        <View style={styles.info}>
          <View style={styles.plateBadge}>
            <Text style={styles.plate}>{vehicle.plate}</Text>
          </View>
          <Text style={styles.model}>{vehicle.model} • {vehicle.year}</Text>
          <Text style={styles.client}>👤 Cliente: {vehicle.clientName}</Text>
        </View>
        <StatusBadge status={vehicle.currentStatus} size="small" />
      </View>
      
      {vehicle.photos && vehicle.photos.length > 0 && (
        <View style={styles.photoContainer}>
          <Image 
            source={{ uri: vehicle.photos[0] }} 
            style={styles.photo} 
            resizeMode="cover"
          />
          <View style={styles.photoBadge}>
            <Text style={styles.photoBadgeText}>🔧 Motor / Peça Interna</Text>
          </View>
        </View>
      )}
      
      <View style={styles.footer}>
        <View style={styles.problemBox}>
          <Text style={styles.problemLabel}>Problema relatado:</Text>
          <Text style={styles.problem} numberOfLines={2}>
            {vehicle.reportedProblem}
          </Text>
        </View>
        
        <View style={styles.metaRow}>
          <Text style={styles.date}>🕒 Entrada: {formattedDate}</Text>
          <Text style={styles.viewDetailsText}>Ver detalhes →</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    padding: spacing.md,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  info: {
    flex: 1,
    marginRight: spacing.sm,
  },
  plateBadge: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  plate: {
    fontSize: 14,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 1.5,
    fontFamily: 'monospace',
  },
  model: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  client: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  photoContainer: {
    position: 'relative',
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: 155,
    backgroundColor: colors.surfaceVariant,
  },
  photoBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  photoBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceVariant,
    paddingTop: spacing.sm,
  },
  problemBox: {
    backgroundColor: colors.background,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.xs,
  },
  problemLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  problem: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  date: {
    fontSize: 12,
    color: colors.textMuted,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
});
