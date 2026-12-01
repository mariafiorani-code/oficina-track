import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, borderRadius } from '../theme/colors';
import { VehicleCard } from '../components/VehicleCard';
import { Header } from '../components/Header';
import { NotificationsModal } from '../components/NotificationsModal';
import { notificationService, AppNotification } from '../services/notificationService';
import { useVehicles } from '../hooks/useVehicles';
import { useAuth } from '../context/AuthContext';
import { VehicleStatus, STATUS_LABELS, STATUS_ICONS } from '../types';

const STATUS_FILTERS: { key: VehicleStatus | 'all'; label: string; icon: string }[] = [
  { key: 'all', label: 'Todos', icon: '🚗' },
  { key: 'received', label: 'Recebido', icon: '📥' },
  { key: 'budgeting', label: 'Orçando', icon: '💰' },
  { key: 'waiting_part', label: 'Aguard. Peça', icon: '📦' },
  { key: 'repairing', label: 'Em Reparo', icon: '🔧' },
  { key: 'ready', label: 'Pronto', icon: '✅' },
];

export const VehicleListScreen: React.FC<any> = ({ navigation }) => {
  const { user, switchRole } = useAuth();
  
  const { 
    vehicles, 
    allVehicles, 
    loading, 
    error, 
    refetch,
    selectedStatus,
    setSelectedStatus,
    searchQuery,
    setSearchQuery 
  } = useVehicles(user);

  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const list = await notificationService.getNotificationsForUser(user);
      setNotifications(list);
      setUnreadNotifCount(list.filter(n => !n.read).length);
    } catch (e) {
      console.error('Erro ao carregar notificações:', e);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
      const unsubscribe = notificationService.subscribeToNotifications(user, (liveList) => {
        setNotifications(liveList);
        setUnreadNotifCount(liveList.filter(n => !n.read).length);
      });
      return () => unsubscribe();
    }, [loadNotifications, user])
  );

  const handleRefresh = async () => {
    await Promise.all([refetch(), loadNotifications()]);
  };

  const isMechanic = user?.role === 'mechanic';

  // Contadores para o banner de status
  const inRepairCount = allVehicles.filter(v => v.currentStatus === 'repairing').length;
  const readyCount = allVehicles.filter(v => v.currentStatus === 'ready').length;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header com perfil, busca e notificações estilizado conforme a imagem 2 */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNotificationPress={() => setNotificationsVisible(true)}
        unreadCount={unreadNotifCount}
      />

      <FlatList
        data={vehicles}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <VehicleCard
            vehicle={item}
            onPress={() => navigation.navigate('VehicleDetails', { vehicleId: item.id })}
          />
        )}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl 
            refreshing={loading} 
            onRefresh={handleRefresh} 
            colors={[colors.primary]} 
          />
        }
        ListHeaderComponent={
          <View style={styles.listHeaderArea}>
            {/* Role switch pill banner */}
            <View style={styles.roleBanner}>
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>
                  {isMechanic ? 'MODO OFICINA (SEU CARLOS)' : `CLIENTE: ${user?.name?.toUpperCase() || 'CLIENTE'}`}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.switchButton} 
                onPress={() => navigation.navigate('Auth')}
                activeOpacity={0.8}
              >
                <Text style={styles.switchButtonText}>Trocar de Conta ⇄</Text>
              </TouchableOpacity>
            </View>

            {/* Hero Card Banner inspirado na Imagem 2 ("Grab Your Vehicle Parts") */}
            <View style={styles.heroBanner}>
              <Image
                source={{ uri: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80' }}
                style={[StyleSheet.absoluteFillObject, { borderRadius: borderRadius.xl }]}
                resizeMode="cover"
              />
              <View style={styles.heroOverlay}>
                <View style={styles.heroBadge}>
                  <Text style={styles.heroBadgeText}>OFICINA DO CARLOS</Text>
                </View>
                <Text style={styles.heroTitle}>
                  {isMechanic 
                    ? `${inRepairCount} veículos em bancada e ${readyCount} prontos` 
                    : `${user?.name || 'Cliente'} • Acompanhe seu carro`}
                </Text>
                <Text style={styles.heroSubtitle}>
                  Atualizações fotográficas e aprovação digital de orçamentos.
                </Text>
              </View>
            </View>

            {/* Categorias / Etapas no estilo circular / pill da Imagem 2 */}
            <View style={styles.categorySection}>
              <View style={styles.sectionTitleRow}>
                <Text style={styles.sectionTitle}>Filtrar por Etapa</Text>
                <Text style={styles.sectionCount}>{vehicles.length} veículo(s)</Text>
              </View>

              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryScroll}
              >
                {STATUS_FILTERS.map((filter) => {
                  const isSelected = selectedStatus === filter.key;
                  return (
                    <TouchableOpacity
                      key={filter.key}
                      style={[
                        styles.categoryChip,
                        isSelected && styles.categoryChipActive,
                      ]}
                      onPress={() => setSelectedStatus(filter.key)}
                      activeOpacity={0.8}
                    >
                      <View style={[
                        styles.categoryIconCircle,
                        isSelected && styles.categoryIconCircleActive,
                      ]}>
                        <Text style={styles.categoryIcon}>{filter.icon}</Text>
                      </View>
                      <Text style={[
                        styles.categoryLabel,
                        isSelected && styles.categoryLabelActive,
                      ]}>
                        {filter.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionTitle}>
                {isMechanic ? 'Veículos no Pátio' : 'Seus Veículos em Serviço'}
              </Text>
              {isMechanic && (
                <TouchableOpacity
                  style={styles.addVehicleHeaderBtn}
                  onPress={() => navigation.navigate('AddVehicle')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addVehicleHeaderBtnText}>+ Novo Veículo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyTitle}>Nenhum veículo encontrado</Text>
              <Text style={styles.emptySubtitle}>
                Tente ajustar os filtros ou cadastrar um novo veículo.
              </Text>
            </View>
          ) : (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
          )
        }
      />

      {/* FAB para o Seu Carlos cadastrar novo veículo com 1 toque */}
      {isMechanic && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('AddVehicle')}
          activeOpacity={0.88}
        >
          <Text style={styles.fabIcon}>+</Text>
          <Text style={styles.fabText}>Novo Carro</Text>
        </TouchableOpacity>
      )}

      {/* Modal de Notificações em Tempo Real */}
      <NotificationsModal
        visible={notificationsVisible}
        onClose={() => {
          setNotificationsVisible(false);
          loadNotifications();
        }}
        notifications={notifications}
        onRefresh={loadNotifications}
        onSelectVehicle={(vehicleId) => {
          navigation.navigate('VehicleDetails', { vehicleId });
        }}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: 130,
  },
  listHeaderArea: {
    paddingTop: spacing.md,
  },
  roleBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roleBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  switchButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  switchButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  heroBanner: {
    height: 160,
    marginBottom: spacing.lg,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    justifyContent: 'center',
  },
  heroBadge: {
    backgroundColor: colors.primary,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: spacing.xs,
  },
  heroBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.white,
    lineHeight: 24,
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 12,
    color: '#E2E8F0',
    lineHeight: 16,
  },
  categorySection: {
    marginBottom: spacing.md,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  sectionCount: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },
  categoryScroll: {
    paddingRight: spacing.md,
    gap: spacing.sm,
    paddingVertical: 4,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  categoryIconCircleActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  categoryIcon: {
    fontSize: 13,
  },
  categoryLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  categoryLabelActive: {
    color: colors.white,
    fontWeight: '700',
  },
  emptyContainer: {
    padding: spacing.xl,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginTop: spacing.md,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  addVehicleHeaderBtn: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  addVehicleHeaderBtnText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  loader: {
    marginTop: 40,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 90,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: borderRadius.full,
    elevation: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    zIndex: 999,
  },
  fabIcon: {
    fontSize: 22,
    color: colors.white,
    fontWeight: '400',
    marginRight: 6,
    marginTop: -2,
  },
  fabText: {
    fontSize: 14,
    color: colors.white,
    fontWeight: '700',
  },
});
