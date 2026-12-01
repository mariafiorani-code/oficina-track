import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';
import { Vehicle, VehicleStatus, STATUS_LABELS, UserProfile } from '../types';

const NOTIFICATIONS_KEY = '@oficina_track_notifications_v3';

// Configura como as notificações push/locais aparecem com o app aberto
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export interface AppNotification {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  vehicleModel: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  recipientRole: 'mechanic' | 'client';
  recipientId?: string;
  type?: 'budget_approved' | 'budget_rejected' | 'status_changed' | 'photo_updated' | 'budget_created';
}

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif_init_1',
    vehicleId: 'veh_001',
    vehiclePlate: 'ABC-1234',
    vehicleModel: 'Gol 1.6 MSI',
    title: '🔧 Veículo em Reparo',
    message: 'Seu Gol 2015 (ABC-1234) está em reparo. Previsão de entrega: amanhã às 14h.',
    timestamp: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
    read: false,
    recipientRole: 'client',
    recipientId: 'client_001',
    type: 'status_changed'
  },
  {
    id: 'notif_init_2',
    vehicleId: 'veh_003',
    vehiclePlate: 'GHI-9012',
    vehicleModel: 'Corolla Altis',
    title: '💰 Orçamento Disponível',
    message: 'Seu Carlos enviou o orçamento de R$ 555,00 para revisão do Corolla. Toque para aprovar.',
    timestamp: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    read: false,
    recipientRole: 'client',
    recipientId: 'client_003',
    type: 'budget_created'
  },
  {
    id: 'notif_init_3',
    vehicleId: 'veh_001',
    vehiclePlate: 'ABC-1234',
    vehicleModel: 'Gol 1.6 MSI',
    title: '✅ Orçamento Aprovado!',
    message: 'Roberto Silva aprovou o orçamento de R$ 940,00 do Gol (ABC-1234). Você já pode iniciar o reparo!',
    timestamp: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    read: false,
    recipientRole: 'mechanic',
    type: 'budget_approved'
  }
];

const filterForUser = (all: AppNotification[], user: UserProfile | null): AppNotification[] => {
  if (!user) return [];
  if (user.role === 'mechanic') {
    return all.filter(n => n.recipientRole === 'mechanic');
  }
  return all.filter(
    n => n.recipientRole === 'client' && (!n.recipientId || n.recipientId === user.id)
  );
};

export const notificationService = {
  // Registra permissões do Expo Notifications, cria canal Android e salva Expo Push Token no Firestore
  async registerForPushNotificationsAsync(user?: UserProfile | null): Promise<string | null> {
    if (Platform.OS === 'web') return null;

    try {
      if (Platform.OS === 'android') {
        try {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'Atualizações OficinaTrack',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#1E6FFB',
          });
        } catch {
          // Alguns ambientes do Expo Go no Android rejeitam setNotificationChannelAsync sem projeto nativo
        }
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted' || !Device.isDevice) {
        return null;
      }

      const tokenData = await Notifications.getExpoPushTokenAsync();
      const token = tokenData.data;

      if (token && user && isFirebaseConfigured) {
        try {
          await setDoc(
            doc(db, 'users', user.id),
            { pushToken: token, updatedAt: new Date().toISOString() },
            { merge: true }
          );
        } catch {
          // Silencioso caso usuário ainda não tenha permissão de escrita
        }
      }

      return token;
    } catch {
      // No Expo Go SDK 53+, Push Token remoto requer build de desenvolvimento/EAS; notificações locais e em tempo real continuam funcionando
      return null;
    }
  },

  // Dispara notificação nativa imediata na barra do dispositivo via expo-notifications
  async triggerLocalNotification(title: string, body: string, data?: Record<string, unknown>): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data: data || {},
          sound: true,
        },
        trigger: null,
      });
    } catch (error) {
      console.warn('Erro ao agendar notificação local:', error);
    }
  },

  // Envia Push Notification remota via Expo Push API usando o token salvo no Firestore
  async sendRemotePushToUser(
    targetUserId: string,
    title: string,
    body: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    if (!isFirebaseConfigured || !targetUserId) return;
    try {
      const userSnap = await getDoc(doc(db, 'users', targetUserId));
      const pushToken = userSnap.exists() ? userSnap.data()?.pushToken : null;
      if (!pushToken || typeof pushToken !== 'string' || !pushToken.startsWith('ExponentPushToken')) {
        return;
      }

      await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: pushToken,
          sound: 'default',
          title,
          body,
          data: data || {},
        }),
      });
    } catch (error) {
      console.warn('Falha ao enviar push notification remota:', error);
    }
  },

  async _getLocalAll(): Promise<AppNotification[]> {
    try {
      const data = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
      if (data) {
        return JSON.parse(data);
      }
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(INITIAL_NOTIFICATIONS));
      return INITIAL_NOTIFICATIONS;
    } catch {
      return INITIAL_NOTIFICATIONS;
    }
  },

  async _saveLocalAll(notifications: AppNotification[]): Promise<void> {
    try {
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    } catch (e) {
      console.error('Erro ao salvar notificações:', e);
    }
  },

  async _getAll(): Promise<AppNotification[]> {
    if (isFirebaseConfigured) {
      try {
        const q = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const list = snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }));
          await this._saveLocalAll(list);
          return list;
        }
        // Semeia notificações iniciais em um Firestore recém-criado
        const batch = writeBatch(db);
        for (const item of INITIAL_NOTIFICATIONS) {
          batch.set(doc(db, 'notifications', item.id), item);
        }
        await batch.commit();
        await this._saveLocalAll(INITIAL_NOTIFICATIONS);
        return INITIAL_NOTIFICATIONS;
      } catch (error) {
        console.warn('Firestore notifications fallback para local:', error);
      }
    }
    return this._getLocalAll();
  },

  // Retorna notificações específicas do usuário logado (Mecânico vs Cliente)
  async getNotificationsForUser(user: UserProfile | null): Promise<AppNotification[]> {
    const all = await this._getAll();
    return filterForUser(all, user);
  },

  // Escuta notificações em tempo real no Firestore e dispara alerta local ao chegar nova notificação
  subscribeToNotifications(
    user: UserProfile | null,
    onUpdate: (notifications: AppNotification[]) => void
  ): () => void {
    if (!user || !isFirebaseConfigured) {
      return () => {};
    }

    let initialLoad = true;
    const knownIds = new Set<string>();
    const q = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'));

    return onSnapshot(
      q,
      (snapshot) => {
        const all = snapshot.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<AppNotification, 'id'>),
        }));
        this._saveLocalAll(all);

        const userNotifs = filterForUser(all, user);
        if (initialLoad) {
          userNotifs.forEach(n => knownIds.add(n.id));
          initialLoad = false;
        } else {
          userNotifs.forEach(n => {
            if (!knownIds.has(n.id) && !n.read) {
              knownIds.add(n.id);
              this.triggerLocalNotification(n.title, n.message, { vehicleId: n.vehicleId });
            }
          });
        }
        onUpdate(userNotifs);
      },
      (error) => {
        console.warn('Erro no listener de notificações Firestore:', error);
      }
    );
  },

  async getUnreadCount(user: UserProfile | null): Promise<number> {
    const list = await this.getNotificationsForUser(user);
    return list.filter(n => !n.read).length;
  },

  async addNotification(notif: Omit<AppNotification, 'id' | 'timestamp' | 'read'>): Promise<AppNotification> {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      read: false,
    };

    const all = await this._getLocalAll();
    await this._saveLocalAll([newNotif, ...all]);

    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'notifications', newNotif.id), newNotif);
      } catch (error) {
        console.warn('Erro ao gravar notificação no Firestore:', error);
      }

      const targetUserId = notif.recipientRole === 'mechanic' ? 'mechanic_001' : notif.recipientId;
      if (targetUserId) {
        await this.sendRemotePushToUser(targetUserId, notif.title, notif.message, {
          vehicleId: notif.vehicleId,
          type: notif.type,
        });
      }
    }

    return newNotif;
  },

  // Notificação para o SEU CARLOS quando o cliente aprova o orçamento
  async notifyMechanicBudgetApproved(vehicle: Vehicle, budgetAmount: number, clientName: string): Promise<void> {
    await this.addNotification({
      vehicleId: vehicle.id,
      vehiclePlate: vehicle.plate,
      vehicleModel: vehicle.model,
      title: '✅ Orçamento Aprovado!',
      message: `${clientName} APROVOU o orçamento de R$ ${budgetAmount.toFixed(2).replace('.', ',')} do veículo ${vehicle.model} (${vehicle.plate}). Pode iniciar o reparo!`,
      recipientRole: 'mechanic',
      type: 'budget_approved'
    });
  },

  // Notificação para o SEU CARLOS quando o cliente recusa o orçamento
  async notifyMechanicBudgetRejected(vehicle: Vehicle, clientName: string): Promise<void> {
    await this.addNotification({
      vehicleId: vehicle.id,
      vehiclePlate: vehicle.plate,
      vehicleModel: vehicle.model,
      title: '⚠️ Orçamento Recusado',
      message: `${clientName} RECUSOU o orçamento do veículo ${vehicle.model} (${vehicle.plate}). Entre em contato via WhatsApp para alinhar.`,
      recipientRole: 'mechanic',
      type: 'budget_rejected'
    });
  },

  // Notificação para o CLIENTE quando o Seu Carlos atualiza o status
  async notifyClientStatusChanged(vehicle: Vehicle, newStatus: VehicleStatus): Promise<void> {
    const label = STATUS_LABELS[newStatus];
    await this.addNotification({
      vehicleId: vehicle.id,
      vehiclePlate: vehicle.plate,
      vehicleModel: vehicle.model,
      title: `🔄 Status: ${label}`,
      message: `Seu ${vehicle.model} (${vehicle.plate}) mudou para a etapa "${label}".`,
      recipientRole: 'client',
      recipientId: vehicle.clientId,
      type: 'status_changed'
    });
  },

  // Notificação para o CLIENTE quando o Seu Carlos atualiza/adiciona foto da peça
  async notifyClientPhotoUpdated(vehicle: Vehicle): Promise<void> {
    await this.addNotification({
      vehicleId: vehicle.id,
      vehiclePlate: vehicle.plate,
      vehicleModel: vehicle.model,
      title: '📸 Nova Foto da Peça',
      message: `Seu Carlos adicionou uma nova foto da peça/motor do seu ${vehicle.model} (${vehicle.plate}). Toque para conferir!`,
      recipientRole: 'client',
      recipientId: vehicle.clientId,
      type: 'photo_updated'
    });
  },

  // Notificação para o CLIENTE quando o Seu Carlos envia orçamento
  async notifyClientBudgetCreated(vehicle: Vehicle, totalAmount: number): Promise<void> {
    await this.addNotification({
      vehicleId: vehicle.id,
      vehiclePlate: vehicle.plate,
      vehicleModel: vehicle.model,
      title: '💰 Orçamento Disponível',
      message: `Seu Carlos enviou o orçamento de R$ ${totalAmount.toFixed(2).replace('.', ',')} para o ${vehicle.model} (${vehicle.plate}). Toque para revisar e aprovar.`,
      recipientRole: 'client',
      recipientId: vehicle.clientId,
      type: 'budget_created'
    });
  },

  // Marca todas as notificações do usuário como lidas
  async markAllAsRead(user: UserProfile | null): Promise<void> {
    if (!user) return;
    const all = await this._getAll();
    const toUpdate: string[] = [];
    const updated = all.map(n => {
      const belongs =
        (user.role === 'mechanic' && n.recipientRole === 'mechanic') ||
        (user.role === 'client' && n.recipientRole === 'client' && (!n.recipientId || n.recipientId === user.id));
      if (belongs && !n.read) {
        toUpdate.push(n.id);
        return { ...n, read: true };
      }
      return n;
    });
    await this._saveLocalAll(updated);

    if (isFirebaseConfigured && toUpdate.length > 0) {
      try {
        await Promise.all(toUpdate.map(id => updateDoc(doc(db, 'notifications', id), { read: true })));
      } catch (error) {
        console.warn('Erro ao marcar lidas no Firestore:', error);
      }
    }
  },

  // Limpa notificações do usuário
  async clearAll(user: UserProfile | null): Promise<void> {
    if (!user) return;
    const all = await this._getAll();
    const toDelete: string[] = [];
    const remaining = all.filter(n => {
      const belongs =
        (user.role === 'mechanic' && n.recipientRole === 'mechanic') ||
        (user.role === 'client' && n.recipientRole === 'client' && (!n.recipientId || n.recipientId === user.id));
      if (belongs) {
        toDelete.push(n.id);
        return false;
      }
      return true;
    });
    await this._saveLocalAll(remaining);

    if (isFirebaseConfigured && toDelete.length > 0) {
      try {
        const batch = writeBatch(db);
        toDelete.forEach(id => batch.delete(doc(db, 'notifications', id)));
        await batch.commit();
      } catch (error) {
        console.warn('Erro ao limpar notificações no Firestore:', error);
      }
    }
  }
};
