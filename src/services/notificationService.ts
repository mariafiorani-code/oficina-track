import AsyncStorage from '@react-native-async-storage/async-storage';
import { Vehicle, VehicleStatus, STATUS_LABELS } from '../types';

const NOTIFICATIONS_KEY = '@oficina_track_notifications';

export interface AppNotification {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  vehicleModel: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export const notificationService = {
  async getNotifications(): Promise<AppNotification[]> {
    try {
      const data = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
      if (data) return JSON.parse(data);
      return [
        {
          id: 'notif_1',
          vehicleId: 'veh_001',
          vehiclePlate: 'ABC-1234',
          vehicleModel: 'Gol 1.6',
          title: '🔧 Veículo em Reparo',
          message: 'Seu Gol 2015 (ABC-1234) está em reparo. Previsão de entrega: amanhã às 14h.',
          timestamp: new Date(Date.now() - 3600 * 1000 * 2).toISOString(),
          read: false
        },
        {
          id: 'notif_2',
          vehicleId: 'veh_003',
          vehiclePlate: 'GHI-9012',
          vehicleModel: 'Corolla Altis',
          title: '💰 Orçamento Disponível',
          message: 'Seu Carlos enviou o orçamento para revisão do seu Corolla. Toque para aprovar.',
          timestamp: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
          read: true
        }
      ];
    } catch {
      return [];
    }
  },

  async sendStatusChangeNotification(
    vehicle: Vehicle, 
    newStatus: VehicleStatus
  ): Promise<AppNotification> {
    const statusLabel = STATUS_LABELS[newStatus];
    const newNotif: AppNotification = {
      id: `notif_${Date.now()}`,
      vehicleId: vehicle.id,
      vehiclePlate: vehicle.plate,
      vehicleModel: vehicle.model,
      title: `Status: ${statusLabel}`,
      message: `Seu ${vehicle.model} (${vehicle.plate}) mudou para: ${statusLabel}.`,
      timestamp: new Date().toISOString(),
      read: false
    };

    try {
      const current = await this.getNotifications();
      const updated = [newNotif, ...current];
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Erro ao registrar notificação', e);
    }

    return newNotif;
  },

  async markAllAsRead(): Promise<void> {
    try {
      const current = await this.getNotifications();
      const updated = current.map(n => ({ ...n, read: true }));
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  }
};
