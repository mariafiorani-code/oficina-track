export type VehicleStatus = 
  | 'received' 
  | 'budgeting' 
  | 'waiting_part' 
  | 'repairing' 
  | 'ready';

export type UserRole = 'mechanic' | 'client';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatarUrl?: string;
  password?: string;
}

export interface Vehicle {
  id: string;
  plate: string;
  model: string;
  year: number;
  color: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  reportedProblem: string;
  entryDate: string; // ISO string para serialização segura
  currentStatus: VehicleStatus;
  photos: string[];
  mechanicId: string;
  notes?: string;
}

export interface StatusHistory {
  id: string;
  vehicleId: string;
  status: VehicleStatus;
  changedAt: string;
  changedBy: string;
  notes?: string;
}

export interface BudgetItem {
  id: string;
  type: 'part' | 'service';
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Budget {
  id: string;
  vehicleId: string;
  items: BudgetItem[];
  totalAmount: number;
  laborCost: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvedAt?: string;
}

export const STATUS_LABELS: Record<VehicleStatus, string> = {
  received: 'Recebido',
  budgeting: 'Orçando',
  waiting_part: 'Aguardando Peça',
  repairing: 'Em Reparo',
  ready: 'Pronto para Retirada',
};

export const STATUS_COLORS: Record<VehicleStatus, string> = {
  received: '#2563EB',
  budgeting: '#F59E0B',
  waiting_part: '#8B5CF6',
  repairing: '#EA580C',
  ready: '#10B981',
};

export const STATUS_ICONS: Record<VehicleStatus, string> = {
  received: '📥',
  budgeting: '💰',
  waiting_part: '📦',
  repairing: '🔧',
  ready: '✅',
};
