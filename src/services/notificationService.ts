import AsyncStorage from '@react-native-async-storage/async-storage';
import { Vehicle, VehicleStatus, Budget, STATUS_LABELS, UserProfile } from '../types';

const NOTIFICATIONS_KEY = '@oficina_track_notifications_v3';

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
  recipientId?: string; // clientId se for cliente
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

export const notificationService = {
  async _getAll(): Promise<AppNotification[]> {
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

  async _saveAll(notifications: AppNotification[]): Promise<void> {
    try {
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    } catch (e) {
      console.error('Erro ao salvar notificações:', e);
    }
  },

  // Retorna notificações específicas do usuário logado (Mecânico vs Cliente)
  async getNotificationsForUser(user: UserProfile | null): Promise<AppNotification[]> {
    const all = await this._getAll();
    if (!user) return [];

    if (user.role === 'mechanic') {
      // Seu Carlos recebe notificações de aprovação/recusa de orçamento dos clientes
      return all.filter(n => n.recipientRole === 'mechanic');
    }

    // Cliente recebe notificações direcionadas a ele ou ao seu veículo
    return all.filter(n => 
      n.recipientRole === 'client' && 
      (!n.recipientId || n.recipientId === user.id)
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

    const all = await this._getAll();
    const updated = [newNotif, ...all];
    await this._saveAll(updated);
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
    const updated = all.map(n => {
      if (user.role === 'mechanic' && n.recipientRole === 'mechanic') {
        return { ...n, read: true };
      }
      if (user.role === 'client' && n.recipientRole === 'client' && (!n.recipientId || n.recipientId === user.id)) {
        return { ...n, read: true };
      }
      return n;
    });
    await this._saveAll(updated);
  },

  // Limpa notificações do usuário
  async clearAll(user: UserProfile | null): Promise<void> {
    if (!user) return;
    const all = await this._getAll();
    const remaining = all.filter(n => {
      if (user.role === 'mechanic' && n.recipientRole === 'mechanic') {
        return false;
      }
      if (user.role === 'client' && n.recipientRole === 'client' && (!n.recipientId || n.recipientId === user.id)) {
        return false;
      }
      return true;
    });
    await this._saveAll(remaining);
  }
};
