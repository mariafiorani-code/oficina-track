import React, { useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  Image, 
  TouchableOpacity, 
  Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { colors, spacing, borderRadius } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { NotificationsModal } from '../components/NotificationsModal';
import { notificationService, AppNotification } from '../services/notificationService';

export const ProfileScreen: React.FC<any> = ({ navigation }) => {
  const { user, switchRole, signOut } = useAuth();
  const isMechanic = user?.role === 'mechanic';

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

  const getInitials = (name?: string) => {
    if (!name) return 'SC';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const handleShowLGPD = () => {
    Alert.alert(
      'Cuidados Éticos e LGPD (Aula 11)',
      'Este aplicativo faz parte do projeto de extensão universitária Vitrine do Bairro. Todas as informações de placas, fotos e dados pessoais de clientes são protegidas de acordo com as diretrizes da LGPD e para fins educacionais e comunitários.'
    );
  };

  const handleShowAbout = () => {
    Alert.alert(
      'OficinaTrack • Grupo 3',
      'Tema: "Seu carro sob vigilância, do orçamento à entrega"\n\nDesenvolvido com React Native + TypeScript + Firebase Firestore para resolver o problema de comunicação da Oficina do Carlos.'
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Sair da Conta',
      'Deseja retornar à tela de boas-vindas?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Sair', 
          style: 'destructive',
          onPress: async () => {
            await signOut();
            navigation.replace('Auth');
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.navBar}>
        <Text style={styles.navTitle}>Meu Perfil</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* User Card no estilo da Imagem 2 */}
        <View style={styles.profileHeaderCard}>
          <View style={[
            styles.avatarBadge,
            isMechanic ? styles.avatarBadgeMechanic : styles.avatarBadgeClient
          ]}>
            <Text style={styles.avatarInitials}>{getInitials(user?.name)}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name}</Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <View style={styles.roleTag}>
              <Text style={styles.roleTagText}>
                {isMechanic ? '🔧 MECÂNICO RESPONSÁVEL' : '🚗 CLIENTE / PROPRIETÁRIO'}
              </Text>
            </View>
          </View>
        </View>

        {/* Seção Geral estilizada como na Imagem 2 */}
        <Text style={styles.sectionHeader}>Geral</Text>
        <View style={styles.menuCard}>
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => navigation.navigate('Auth')}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: colors.primaryLight }]}>
                <Text style={styles.menuIcon}>⇄</Text>
              </View>
              <View>
                <Text style={styles.menuItemTitle}>Trocar de Conta / Modo</Text>
                <Text style={styles.menuItemSub}>
                  Entrar como {isMechanic ? 'Cliente' : 'Mecânico (com PIN)'}
                </Text>
              </View>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => setNotificationsVisible(true)}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={styles.menuIconBox}>
                <Text style={styles.menuIcon}>🔔</Text>
              </View>
              <View>
                <Text style={styles.menuItemTitle}>Notificações do App</Text>
                <Text style={styles.menuItemSub}>
                  {unreadNotifCount > 0 
                    ? `${unreadNotifCount} nova(s) atualização(ões)` 
                    : 'Histórico de avisos e orçamentos'}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {unreadNotifCount > 0 && (
                <View style={[styles.badgePill, { backgroundColor: colors.error, marginRight: 8 }]}>
                  <Text style={styles.badgePillText}>{unreadNotifCount}</Text>
                </View>
              )}
              <Text style={styles.chevron}>›</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={() => Alert.alert('Oficina do Carlos', 'Endereço: Rua dos Mecânicos, 125 - Bairro das Flores\nTelefone: (11) 98888-7766\nCNPJ: 12.345.678/0001-90')}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={styles.menuIconBox}>
                <Text style={styles.menuIcon}>🏢</Text>
              </View>
              <Text style={styles.menuItemTitle}>Dados da Oficina</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Seção Preferências & Extensão */}
        <Text style={styles.sectionHeader}>Preferências & Projeto</Text>
        <View style={styles.menuCard}>
          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleShowLGPD}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={styles.menuIconBox}>
                <Text style={styles.menuIcon}>🛡️</Text>
              </View>
              <Text style={styles.menuItemTitle}>Privacidade e LGPD</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleShowAbout}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={styles.menuIconBox}>
                <Text style={styles.menuIcon}>ℹ️</Text>
              </View>
              <Text style={styles.menuItemTitle}>Sobre o OficinaTrack</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.menuItem}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <View style={styles.menuItemLeft}>
              <View style={[styles.menuIconBox, { backgroundColor: '#FEE2E2' }]}>
                <Text style={styles.menuIcon}>🚪</Text>
              </View>
              <Text style={[styles.menuItemTitle, { color: colors.error }]}>Sair da Conta</Text>
            </View>
            <Text style={[styles.chevron, { color: colors.error }]}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footerNote}>
          <Text style={styles.footerNoteText}>
            OficinaTrack v1.0.0 • Programação para Dispositivos Móveis
          </Text>
        </View>
      </ScrollView>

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
  navBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  navTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: 90,
  },
  profileHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.xl,
    marginBottom: spacing.lg,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBadgeMechanic: {
    backgroundColor: colors.secondary,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  avatarBadgeClient: {
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.primaryLight,
  },
  avatarInitials: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1,
  },
  profileInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  profileEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  roleTag: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  roleTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  menuCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    elevation: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  menuIcon: {
    fontSize: 16,
  },
  menuItemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  menuItemSub: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  chevron: {
    fontSize: 22,
    color: colors.textMuted,
    fontWeight: '300',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 66,
  },
  footerNote: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  footerNoteText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgePillText: {
    fontSize: 11,
    color: '#FFF',
    fontWeight: '800',
  },
});
