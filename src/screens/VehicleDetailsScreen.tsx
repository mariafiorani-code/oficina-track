import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  Image, 
  TouchableOpacity, 
  ActivityIndicator,
  Alert,
  Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius } from '../theme/colors';
import { StatusBadge } from '../components/StatusBadge';
import { BudgetItem } from '../components/BudgetItem';
import { LargeButton } from '../components/LargeButton';
import { firestoreService } from '../services/firestoreService';
import { storageService } from '../services/storageService';
import { useAuth } from '../context/AuthContext';
import { 
  Vehicle, 
  Budget, 
  StatusHistory, 
  VehicleStatus, 
  STATUS_LABELS, 
  STATUS_COLORS 
} from '../types';

export const VehicleDetailsScreen: React.FC<any> = ({ route, navigation }) => {
  const { vehicleId } = route.params;
  const { user } = useAuth();
  const isMechanic = user?.role === 'mechanic';

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [budget, setBudget] = useState<Budget | null>(null);
  const [history, setHistory] = useState<StatusHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'timeline' | 'photos' | 'budget'>('timeline');
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  const loadVehicleData = async () => {
    try {
      setLoading(true);
      const veh = await firestoreService.getVehicleById(vehicleId);
      const bgt = await firestoreService.getBudgetByVehicle(vehicleId);
      const hist = await firestoreService.getStatusHistory(vehicleId);
      
      setVehicle(veh);
      setBudget(bgt);
      setHistory(hist);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicleData();
    const unsubscribe = navigation.addListener('focus', () => {
      loadVehicleData();
    });
    return unsubscribe;
  }, [navigation, vehicleId]);

  const handleApproveBudget = async () => {
    if (!budget) return;
    try {
      await firestoreService.approveBudget(budget.id);
      Alert.alert('Sucesso! 🎉', 'Orçamento aprovado. Seu Carlos foi notificado e iniciará o reparo.');
      loadVehicleData();
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível aprovar o orçamento');
    }
  };

  const handleRejectBudget = async () => {
    if (!budget) return;
    Alert.alert(
      'Recusar Orçamento',
      'Deseja realmente recusar este orçamento? Seu Carlos entrará em contato para alinhar detalhes.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Confirmar Recusa', 
          style: 'destructive',
          onPress: async () => {
            await firestoreService.rejectBudget(budget.id);
            loadVehicleData();
          }
        }
      ]
    );
  };

  const handleAddPhoto = async () => {
    Alert.alert(
      'Anexar Foto da Peça / Problema',
      'Como deseja capturar a imagem?',
      [
        {
          text: 'Câmera (Tirar Foto)',
          onPress: async () => {
            const uri = await storageService.takePhoto();
            if (uri && vehicle) {
              const updatedPhotos = [...(vehicle.photos || []), uri];
              setVehicle({ ...vehicle, photos: updatedPhotos });
              Alert.alert('Foto anexada!', 'Foto adicionada à galeria do veículo.');
            }
          }
        },
        {
          text: 'Galeria',
          onPress: async () => {
            const uri = await storageService.pickImage();
            if (uri && vehicle) {
              const updatedPhotos = [...(vehicle.photos || []), uri];
              setVehicle({ ...vehicle, photos: updatedPhotos });
              Alert.alert('Foto anexada!', 'Foto adicionada à galeria do veículo.');
            }
          }
        },
        { text: 'Cancelar', style: 'cancel' }
      ]
    );
  };

  const handleOpenWhatsApp = () => {
    if (!vehicle?.clientPhone) return;
    const phone = vehicle.clientPhone.replace(/\D/g, '');
    const message = `Olá, aqui é da Oficina do Carlos sobre o seu veículo ${vehicle.model} (${vehicle.plate}).`;
    Linking.openURL(`https://api.whatsapp.com/send?phone=55${phone}&text=${encodeURIComponent(message)}`);
  };

  if (loading || !vehicle) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  const STAGES: VehicleStatus[] = ['received', 'budgeting', 'waiting_part', 'repairing', 'ready'];
  const currentStageIndex = STAGES.indexOf(vehicle.currentStatus);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Bar inspirada na tela da Imagem 2 (Product Details) */}
      <View style={styles.navBar}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.navTitle}>Detalhes do Veículo</Text>
        <TouchableOpacity 
          style={styles.whatsappNavButton}
          onPress={handleOpenWhatsApp}
        >
          <Text style={styles.whatsappNavIcon}>💬</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Card de Imagem Principal estilo Imagem 2 */}
        <View style={styles.imageCard}>
          {vehicle.photos && vehicle.photos.length > 0 ? (
            <Image 
              source={{ uri: vehicle.photos[selectedPhotoIndex] || vehicle.photos[0] }} 
              style={styles.mainImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.noPhotoBox}>
              <Text style={styles.noPhotoText}>Sem fotos cadastradas</Text>
            </View>
          )}

          {/* Miniaturas de fotos */}
          {vehicle.photos && vehicle.photos.length > 1 && (
            <ScrollView horizontal style={styles.thumbnailRow} showsHorizontalScrollIndicator={false}>
              {vehicle.photos.map((photo, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => setSelectedPhotoIndex(idx)}
                  style={[
                    styles.thumbnail,
                    selectedPhotoIndex === idx && styles.thumbnailActive
                  ]}
                >
                  <Image source={{ uri: photo }} style={styles.thumbnailImg} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Informações Básicas do Veículo */}
        <View style={styles.infoCard}>
          <View style={styles.titleRow}>
            <View>
              <View style={styles.plateBadge}>
                <Text style={styles.plateText}>{vehicle.plate}</Text>
              </View>
              <Text style={styles.modelText}>{vehicle.model}</Text>
              <Text style={styles.yearColorText}>{vehicle.year} • Cor {vehicle.color}</Text>
            </View>
            <StatusBadge status={vehicle.currentStatus} />
          </View>

          <View style={styles.clientBox}>
            <Text style={styles.clientLabel}>Dono do Veículo</Text>
            <Text style={styles.clientNameText}>👤 {vehicle.clientName}</Text>
            <Text style={styles.clientPhoneText}>📞 {vehicle.clientPhone}</Text>
          </View>

          <View style={styles.problemBox}>
            <Text style={styles.problemLabel}>Problema Relatado na Entrada:</Text>
            <Text style={styles.problemText}>{vehicle.reportedProblem}</Text>
          </View>
        </View>

        {/* Tabs no estilo da Imagem 2 (Descriptions / Reviews) */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'timeline' && styles.tabButtonActive]}
            onPress={() => setActiveTab('timeline')}
          >
            <Text style={[styles.tabText, activeTab === 'timeline' && styles.tabTextActive]}>
              Linha do Tempo
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'photos' && styles.tabButtonActive]}
            onPress={() => setActiveTab('photos')}
          >
            <Text style={[styles.tabText, activeTab === 'photos' && styles.tabTextActive]}>
              Fotos & Peças ({vehicle.photos?.length || 0})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'budget' && styles.tabButtonActive]}
            onPress={() => setActiveTab('budget')}
          >
            <Text style={[styles.tabText, activeTab === 'budget' && styles.tabTextActive]}>
              Orçamento {budget ? `(R$ ${budget.totalAmount})` : ''}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Conteúdo da Aba 1: Linha do Tempo / Stepper das 5 Etapas */}
        {activeTab === 'timeline' && (
          <View style={styles.tabContentCard}>
            <Text style={styles.contentHeaderTitle}>Fluxo de Reparo em 5 Etapas</Text>
            <Text style={styles.contentHeaderSubtitle}>
              Seu carro passa por etapas rigorosas de inspeção e teste.
            </Text>

            <View style={styles.stepperContainer}>
              {STAGES.map((stage, index) => {
                const isCompleted = index <= currentStageIndex;
                const isCurrent = index === currentStageIndex;
                return (
                  <View key={stage} style={styles.stepperRow}>
                    <View style={styles.stepperIndicatorCol}>
                      <View style={[
                        styles.stepperDot,
                        isCompleted && { backgroundColor: STATUS_COLORS[stage] },
                        isCurrent && styles.stepperDotCurrent
                      ]}>
                        <Text style={styles.stepperDotText}>
                          {isCompleted ? '✓' : index + 1}
                        </Text>
                      </View>
                      {index < STAGES.length - 1 && (
                        <View style={[
                          styles.stepperLine,
                          index < currentStageIndex && styles.stepperLineCompleted
                        ]} />
                      )}
                    </View>

                    <View style={styles.stepperTextCol}>
                      <Text style={[
                        styles.stepperTitle,
                        isCurrent && { color: STATUS_COLORS[stage], fontWeight: '800' }
                      ]}>
                        {STATUS_LABELS[stage]}
                      </Text>
                      <Text style={styles.stepperDesc}>
                        {stage === 'received' && 'Veículo cadastrado e fotografado na entrada.'}
                        {stage === 'budgeting' && 'Inspeção mecânica e levantamento de custos.'}
                        {stage === 'waiting_part' && 'Peças originais encomendadas da distribuidora.'}
                        {stage === 'repairing' && 'Mão de obra e substituição das peças danificadas.'}
                        {stage === 'ready' && 'Testes de rodagem finalizados e carro limpo para entrega!'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Conteúdo da Aba 2: Fotos & Evidências */}
        {activeTab === 'photos' && (
          <View style={styles.tabContentCard}>
            <View style={styles.photoHeaderRow}>
              <View>
                <Text style={styles.contentHeaderTitle}>Evidências do Problema</Text>
                <Text style={styles.contentHeaderSubtitle}>
                  Fotos das peças antigas e defeituosas para sua segurança.
                </Text>
              </View>
              {isMechanic && (
                <TouchableOpacity style={styles.addPhotoButton} onPress={handleAddPhoto}>
                  <Text style={styles.addPhotoText}>+ Nova Foto</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.photoGrid}>
              {vehicle.photos?.map((photo, i) => (
                <View key={i} style={styles.photoGridItem}>
                  <Image source={{ uri: photo }} style={styles.photoGridImg} />
                  <Text style={styles.photoGridCaption}>
                    {i === 0 ? 'Entrada na Oficina' : `Evidência Peça #${i}`}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Conteúdo da Aba 3: Orçamento Digital */}
        {activeTab === 'budget' && (
          <View style={styles.tabContentCard}>
            <Text style={styles.contentHeaderTitle}>Orçamento Digital Detalhado</Text>
            
            {budget ? (
              <View>
                <View style={styles.budgetStatusPill}>
                  <Text style={styles.budgetStatusLabel}>
                    Status: {budget.status === 'approved' ? '✅ Aprovado pelo Cliente' : budget.status === 'rejected' ? '❌ Recusado' : '⏳ Aguardando Aprovação'}
                  </Text>
                </View>

                {budget.items.map((item) => (
                  <BudgetItem key={item.id} item={item} readOnly />
                ))}

                <View style={styles.budgetSummaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Mão de Obra Especializada</Text>
                    <Text style={styles.summaryValue}>
                      R$ {budget.laborCost.toFixed(2).replace('.', ',')}
                    </Text>
                  </View>
                  <View style={[styles.summaryRow, styles.totalSummaryRow]}>
                    <Text style={styles.totalSummaryLabel}>VALOR TOTAL</Text>
                    <Text style={styles.totalSummaryValue}>
                      R$ {budget.totalAmount.toFixed(2).replace('.', ',')}
                    </Text>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.noBudgetBox}>
                <Text style={styles.noBudgetText}>Nenhum orçamento cadastrado ainda.</Text>
                {isMechanic && (
                  <TouchableOpacity
                    style={styles.createBudgetLink}
                    onPress={() => navigation.navigate('Budget', { vehicleId: vehicle.id })}
                  >
                    <Text style={styles.createBudgetLinkText}>+ Criar Orçamento Agora</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Action Bar estilizado com o botão da Imagem 2 ("Add To Cart") */}
      <View style={styles.bottomBar}>
        {isMechanic ? (
          <View style={styles.mechanicButtonRow}>
            <LargeButton
              label="Atualizar Status (3 Toques)"
              icon="🔄"
              onPress={() => navigation.navigate('UpdateStatus', { 
                vehicleId: vehicle.id, 
                currentStatus: vehicle.currentStatus 
              })}
              style={styles.actionBtnFlex}
            />
            <TouchableOpacity 
              style={styles.iconActionButton}
              onPress={() => navigation.navigate('Budget', { vehicleId: vehicle.id })}
            >
              <Text style={styles.iconActionText}>💰</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.clientButtonArea}>
            {budget && budget.status === 'pending' ? (
              <View style={styles.decisionRow}>
                <LargeButton
                  label="Recusar"
                  variant="outline"
                  onPress={handleRejectBudget}
                  style={styles.halfBtn}
                />
                <LargeButton
                  label="Aprovar Orçamento"
                  icon="✓"
                  onPress={handleApproveBudget}
                  style={styles.halfBtn}
                />
              </View>
            ) : (
              <LargeButton
                label="Falar com Seu Carlos no WhatsApp"
                icon="💬"
                onPress={handleOpenWhatsApp}
              />
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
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
  whatsappNavButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  whatsappNavIcon: {
    fontSize: 18,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  imageCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderBottomLeftRadius: borderRadius.xl,
    borderBottomRightRadius: borderRadius.xl,
  },
  mainImage: {
    width: '100%',
    height: 220,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surfaceVariant,
  },
  noPhotoBox: {
    width: '100%',
    height: 180,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noPhotoText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  thumbnailRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.sm,
    marginRight: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  thumbnailActive: {
    borderColor: colors.primary,
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
  },
  infoCard: {
    backgroundColor: colors.surface,
    margin: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  plateBadge: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  plateText: {
    color: colors.white,
    fontWeight: '800',
    fontSize: 13,
    letterSpacing: 1.5,
    fontFamily: 'monospace',
  },
  modelText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  yearColorText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  clientBox: {
    backgroundColor: colors.surfaceVariant,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.sm,
  },
  clientLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  clientNameText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  clientPhoneText: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  problemBox: {
    backgroundColor: '#FFF8E7',
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
    padding: spacing.sm,
    borderRadius: borderRadius.xs,
  },
  problemLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
    marginBottom: 2,
  },
  problemText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: borderRadius.full,
  },
  tabButtonActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.white,
  },
  tabContentCard: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  contentHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  contentHeaderSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  stepperContainer: {
    marginTop: spacing.xs,
  },
  stepperRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  stepperIndicatorCol: {
    alignItems: 'center',
    width: 32,
    marginRight: spacing.sm,
  },
  stepperDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperDotCurrent: {
    borderWidth: 3,
    borderColor: '#93C5FD',
  },
  stepperDotText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  stepperLine: {
    width: 2,
    flex: 1,
    minHeight: 28,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  stepperLineCompleted: {
    backgroundColor: colors.primary,
  },
  stepperTextCol: {
    flex: 1,
    paddingTop: 2,
  },
  stepperTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  stepperDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  photoHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  addPhotoButton: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  addPhotoText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  photoGridItem: {
    width: '48%',
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  photoGridImg: {
    width: '100%',
    height: 120,
  },
  photoGridCaption: {
    fontSize: 11,
    color: colors.textSecondary,
    padding: 6,
    fontWeight: '600',
  },
  budgetStatusPill: {
    backgroundColor: colors.surfaceVariant,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  budgetStatusLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  budgetSummaryCard: {
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  totalSummaryRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  totalSummaryLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  totalSummaryValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  noBudgetBox: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  noBudgetText: {
    color: colors.textMuted,
    fontSize: 14,
    marginBottom: spacing.sm,
  },
  createBudgetLink: {
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: borderRadius.full,
  },
  createBudgetLinkText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 13,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    elevation: 8,
  },
  mechanicButtonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionBtnFlex: {
    flex: 1,
  },
  iconActionButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconActionText: {
    fontSize: 22,
  },
  clientButtonArea: {
    width: '100%',
  },
  decisionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfBtn: {
    flex: 1,
  },
});
