import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  FlatList, 
  Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../theme/colors';
import { firestoreService } from '../services/firestoreService';
import { notificationService } from '../services/notificationService';
import { BudgetItem as BudgetItemComponent } from '../components/BudgetItem';
import { LargeButton } from '../components/LargeButton';
import { BudgetItem } from '../types';

interface BudgetScreenProps {
  route: any;
  navigation: any;
}

export const BudgetScreen: React.FC<BudgetScreenProps> = ({ route, navigation }) => {
  const { vehicleId } = route.params;
  
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [itemType, setItemType] = useState<'part' | 'service'>('part');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [laborCost, setLaborCost] = useState('150');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadExistingBudget();
  }, [vehicleId]);

  const loadExistingBudget = async () => {
    const existing = await firestoreService.getBudgetByVehicle(vehicleId);
    if (existing) {
      setItems(existing.items);
      setLaborCost(existing.laborCost.toString());
    }
  };

  const addItem = () => {
    if (!description.trim() || !unitPrice.trim()) {
      Alert.alert('Erro', 'Preencha a descrição e o preço unitário do item.');
      return;
    }

    const qty = parseInt(quantity) || 1;
    const price = parseFloat(unitPrice.replace(',', '.')) || 0;

    const newItem: BudgetItem = {
      id: `item_${Date.now()}`,
      type: itemType,
      description: description.trim(),
      quantity: qty,
      unitPrice: price,
      totalPrice: qty * price,
    };

    setItems([...items, newItem]);
    setDescription('');
    setQuantity('1');
    setUnitPrice('');
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const itemsTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const labor = parseFloat(laborCost.replace(',', '.')) || 0;
  const grandTotal = itemsTotal + labor;

  const handleSubmit = async () => {
    if (items.length === 0) {
      Alert.alert('Erro', 'Adicione pelo menos uma peça ou serviço ao orçamento.');
      return;
    }

    setLoading(true);
    try {
      await firestoreService.createBudget({
        vehicleId,
        items,
        totalAmount: grandTotal,
        laborCost: labor,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      // Atualiza também o status do veículo para 'budgeting' se necessário
      await firestoreService.updateVehicleStatus(
        vehicleId,
        'budgeting',
        'mechanic_001',
        `Orçamento gerado: R$ ${grandTotal.toFixed(2).replace('.', ',')}`
      );

      // Notifica o cliente em tempo real
      const vehicle = await firestoreService.getVehicleById(vehicleId);
      if (vehicle) {
        await notificationService.notifyClientBudgetCreated(vehicle, grandTotal);
      }

      Alert.alert(
        'Orçamento Enviado! 💰',
        'O orçamento digital foi transmitido ao cliente. Ele poderá aprovar ou recusar direto pelo aplicativo.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar o orçamento.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.navBar}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>Orçamento Digital</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <BudgetItemComponent 
            item={item} 
            onRemove={() => removeItem(item.id)} 
          />
        )}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.bannerHelp}>
              <Text style={styles.bannerHelpIcon}>💡</Text>
              <Text style={styles.bannerHelpText}>
                Elimine o papel! Monte o orçamento com peças e mão de obra para aprovação do cliente.
              </Text>
            </View>

            {/* Formulário de Adição de Item */}
            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Adicionar Peça ou Serviço</Text>

              {/* Selector de Tipo */}
              <View style={styles.typeSelector}>
                <TouchableOpacity
                  style={[styles.typeButton, itemType === 'part' && styles.typeButtonActive]}
                  onPress={() => setItemType('part')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.typeText, itemType === 'part' && styles.typeTextActive]}>
                    🔩 Peça
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.typeButton, itemType === 'service' && styles.typeButtonActive]}
                  onPress={() => setItemType('service')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.typeText, itemType === 'service' && styles.typeTextActive]}>
                    🔧 Serviço
                  </Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.input}
                value={description}
                onChangeText={setDescription}
                placeholder="Descrição (ex: Pastilha de freio dianteira)"
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.row}>
                <View style={styles.smallInputCol}>
                  <TextInput
                    style={styles.input}
                    value={quantity}
                    onChangeText={setQuantity}
                    placeholder="Qtd"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="number-pad"
                  />
                </View>
                <View style={styles.largeInputCol}>
                  <TextInput
                    style={styles.input}
                    value={unitPrice}
                    onChangeText={setUnitPrice}
                    placeholder="Preço unitário (R$)"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              <TouchableOpacity style={styles.addButton} onPress={addItem} activeOpacity={0.85}>
                <Text style={styles.addButtonText}>+ Inserir no Orçamento</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>Itens Lançados ({items.length})</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyItems}>
            <Text style={styles.emptyItemsText}>
              Nenhum item adicionado ainda. Preencha o formulário acima para compor o orçamento.
            </Text>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footerSection}>
            {/* Campo de Mão de Obra */}
            <View style={styles.laborCard}>
              <View style={styles.laborRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.laborLabel}>Mão de Obra do Mecânico (R$)</Text>
                  <Text style={styles.laborSub}>Valor dos serviços gerais do Seu Carlos</Text>
                </View>
                <TextInput
                  style={styles.laborInput}
                  value={laborCost}
                  onChangeText={setLaborCost}
                  placeholder="0,00"
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            {/* Totalizador */}
            <View style={styles.totalCard}>
              <View>
                <Text style={styles.totalLabel}>TOTAL DO ORÇAMENTO</Text>
                <Text style={styles.totalSub}>Peças (R$ {itemsTotal.toFixed(2)}) + Mão de obra (R$ {labor.toFixed(2)})</Text>
              </View>
              <Text style={styles.totalAmount}>
                R$ {grandTotal.toFixed(2).replace('.', ',')}
              </Text>
            </View>

            <LargeButton
              label={loading ? 'Enviando...' : 'ENVIAR ORÇAMENTO AO CLIENTE'}
              onPress={handleSubmit}
              loading={loading}
              style={styles.submitBtn}
            />
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: colors.text,
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },
  bannerHelp: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  bannerHelpIcon: {
    fontSize: 18,
    marginRight: spacing.sm,
  },
  bannerHelpText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
    lineHeight: 18,
  },
  formCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  typeButtonActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  typeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  typeTextActive: {
    color: colors.primary,
  },
  input: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  smallInputCol: {
    flex: 1,
  },
  largeInputCol: {
    flex: 2,
  },
  addButton: {
    backgroundColor: colors.secondary,
    paddingVertical: 12,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    marginTop: 4,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginVertical: spacing.sm,
  },
  emptyItems: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emptyItemsText: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  footerSection: {
    marginTop: spacing.md,
  },
  laborCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  laborRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  laborLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  laborSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  laborInput: {
    width: 100,
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'right',
  },
  totalCard: {
    backgroundColor: colors.secondary,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  totalLabel: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  totalSub: {
    color: '#CBD5E1',
    fontSize: 11,
    marginTop: 2,
  },
  totalAmount: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800',
  },
  submitBtn: {
    width: '100%',
  },
});
