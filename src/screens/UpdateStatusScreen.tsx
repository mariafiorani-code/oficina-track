import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Alert, 
  TextInput,
  ScrollView 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../theme/colors';
import { firestoreService } from '../services/firestoreService';
import { notificationService } from '../services/notificationService';
import { LargeButton } from '../components/LargeButton';
import { VehicleStatus, STATUS_LABELS, STATUS_COLORS, STATUS_ICONS } from '../types';

interface UpdateStatusScreenProps {
  route: any;
  navigation: any;
}

export const UpdateStatusScreen: React.FC<UpdateStatusScreenProps> = ({ route, navigation }) => {
  const { vehicleId, currentStatus } = route.params;

  const [selectedStatus, setSelectedStatus] = useState<VehicleStatus>(currentStatus);
  const [customNote, setCustomNote] = useState('');
  const [loading, setLoading] = useState(false);

  const statuses: { key: VehicleStatus; label: string; desc: string }[] = [
    { 
      key: 'received', 
      label: 'Recebido', 
      desc: 'Veículo deu entrada e aguarda diagnóstico mecânico.' 
    },
    { 
      key: 'budgeting', 
      label: 'Orçando', 
      desc: 'Levantamento de peças necessárias e cálculo de mão de obra.' 
    },
    { 
      key: 'waiting_part', 
      label: 'Aguardando Peça', 
      desc: 'Peças encomendadas na distribuidora/concessionária.' 
    },
    { 
      key: 'repairing', 
      label: 'Em Reparo', 
      desc: 'Carro no elevador/bancada sendo consertado pelo Seu Carlos.' 
    },
    { 
      key: 'ready', 
      label: 'Pronto para Retirada', 
      desc: 'Serviço finalizado, testes de rodagem aprovados e carro liberado!' 
    },
  ];

  const handleUpdateStatus = async () => {
    if (selectedStatus === currentStatus && !customNote.trim()) {
      Alert.alert('Aviso', 'Selecione um novo status ou adicione uma nota de atualização.');
      return;
    }

    setLoading(true);
    try {
      const noteToSave = customNote.trim() || `Status atualizado para: ${STATUS_LABELS[selectedStatus]}`;
      
      await firestoreService.updateVehicleStatus(
        vehicleId,
        selectedStatus,
        'mechanic_001',
        noteToSave
      );

      const vehicle = await firestoreService.getVehicleById(vehicleId);
      if (vehicle) {
        await notificationService.sendStatusChangeNotification(vehicle, selectedStatus);
      }

      Alert.alert(
        'Status Atualizado! 📲',
        `Novo status: "${STATUS_LABELS[selectedStatus]}". O cliente já foi notificado automaticamente em tempo real e não precisará ligar!`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o status.');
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
        <Text style={styles.navTitle}>Atualização em 3 Toques</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.currentStatusBadge}>
            Status Atual: {STATUS_ICONS[currentStatus as VehicleStatus] || '🚗'} {STATUS_LABELS[currentStatus as VehicleStatus] || currentStatus}
          </Text>
          <Text style={styles.instruction}>
            Toque na nova etapa do veículo para avisar o cliente instantaneamente:
          </Text>
        </View>

        {/* 5 Status Options */}
        <View style={styles.optionsList}>
          {statuses.map((item) => {
            const isSelected = selectedStatus === item.key;
            const isCurrent = currentStatus === item.key;

            return (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.statusCard,
                  isSelected && { borderColor: STATUS_COLORS[item.key], borderWidth: 2, backgroundColor: '#FFFFFF' }
                ]}
                onPress={() => setSelectedStatus(item.key)}
                activeOpacity={0.8}
              >
                <View style={styles.statusCardTop}>
                  <View style={[styles.statusIconBox, { backgroundColor: STATUS_COLORS[item.key] }]}>
                    <Text style={styles.statusIcon}>{STATUS_ICONS[item.key]}</Text>
                  </View>
                  <View style={styles.statusInfo}>
                    <View style={styles.statusNameRow}>
                      <Text style={[styles.statusName, isSelected && { color: STATUS_COLORS[item.key] }]}>
                        {item.label}
                      </Text>
                      {isCurrent && (
                        <View style={styles.currentTag}>
                          <Text style={styles.currentTagText}>Atual</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.statusDesc}>{item.desc}</Text>
                  </View>
                  <View style={[
                    styles.radioCircle,
                    isSelected && { borderColor: STATUS_COLORS[item.key] }
                  ]}>
                    {isSelected && (
                      <View style={[styles.radioDot, { backgroundColor: STATUS_COLORS[item.key] }]} />
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Campo de observações opcionais para o cliente */}
        <View style={styles.noteCard}>
          <Text style={styles.noteTitle}>Recado para o Cliente (Opcional):</Text>
          <TextInput
            style={styles.noteInput}
            placeholder="Ex: Previsão de entrega para amanhã às 15h."
            placeholderTextColor={colors.textMuted}
            value={customNote}
            onChangeText={setCustomNote}
            multiline
            numberOfLines={2}
          />
        </View>

        <LargeButton
          label={loading ? 'Atualizando...' : 'Confirmar e Notificar Cliente'}
          onPress={handleUpdateStatus}
          loading={loading}
          style={styles.confirmBtn}
        />
      </ScrollView>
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
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 40,
  },
  header: {
    marginBottom: spacing.md,
  },
  currentStatusBadge: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  instruction: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
  },
  optionsList: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 1,
  },
  statusCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIconBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  statusIcon: {
    fontSize: 22,
  },
  statusInfo: {
    flex: 1,
  },
  statusNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  currentTag: {
    backgroundColor: colors.surfaceVariant,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  currentTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  statusDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  noteCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  noteTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  noteInput: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: 14,
    color: colors.text,
    minHeight: 60,
  },
  confirmBtn: {
    width: '100%',
  },
});
