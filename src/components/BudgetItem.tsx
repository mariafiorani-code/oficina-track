import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius } from '../theme/colors';
import { BudgetItem as BudgetItemType } from '../types';

interface BudgetItemProps {
  item: BudgetItemType;
  onRemove?: () => void;
  readOnly?: boolean;
}

export const BudgetItem: React.FC<BudgetItemProps> = ({ 
  item, 
  onRemove, 
  readOnly = false 
}) => {
  const isPart = item.type === 'part';

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{isPart ? '🔩' : '🔧'}</Text>
      </View>

      <View style={styles.detailsContainer}>
        <View style={styles.typeBadge}>
          <Text style={styles.typeText}>{isPart ? 'Peça de Reposição' : 'Mão de Obra / Serviço'}</Text>
        </View>
        <Text style={styles.description}>{item.description}</Text>
        <Text style={styles.unitCalc}>
          {item.quantity}x de R$ {item.unitPrice.toFixed(2).replace('.', ',')}
        </Text>
      </View>

      <View style={styles.priceContainer}>
        <Text style={styles.totalPrice}>
          R$ {item.totalPrice.toFixed(2).replace('.', ',')}
        </Text>
        {!readOnly && onRemove && (
          <TouchableOpacity 
            style={styles.deleteButton} 
            onPress={onRemove}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.deleteText}>Excluir</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  icon: {
    fontSize: 20,
  },
  detailsContainer: {
    flex: 1,
  },
  typeBadge: {
    alignSelf: 'flex-start',
    marginBottom: 2,
  },
  typeText: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  description: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  unitCalc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  priceContainer: {
    alignItems: 'flex-end',
    marginLeft: spacing.sm,
  },
  totalPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  deleteButton: {
    marginTop: 4,
  },
  deleteText: {
    fontSize: 12,
    color: colors.error,
    fontWeight: '600',
  },
});
