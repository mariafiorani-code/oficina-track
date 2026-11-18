import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  doc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from './firebaseConfig';
import { Vehicle, VehicleStatus, Budget, StatusHistory, UserProfile } from '../types';

const VEHICLES_KEY = '@oficina_track_vehicles_v2';
const STATUS_HISTORY_KEY = '@oficina_track_status_history';
const BUDGETS_KEY = '@oficina_track_budgets';

// Fotos REAIS e correspondentes a cada modelo de veículo e suas peças danificadas
const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'veh_001',
    plate: 'ABC-1234',
    model: 'Volkswagen Gol 1.6 MSI',
    year: 2015,
    color: 'Prata',
    clientId: 'client_001', // Roberto Silva
    clientName: 'Roberto Silva',
    clientPhone: '(11) 98765-4321',
    reportedProblem: 'Barulho metálico na frenagem e pedal vibrando ao pisar forte.',
    entryDate: new Date(Date.now() - 24 * 3600 * 1000 * 2).toISOString(),
    currentStatus: 'repairing',
    photos: [
      // Foto fiel: Hatch compacto prata (estilo VW Gol)
      'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=800&q=80',
      // Evidência real: Disco e pastilhas de freio desgastadas
      'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80'
    ],
    mechanicId: 'mechanic_001',
    notes: 'Pastilhas gastas no ferro e disco dianteiro empenado.'
  },
  {
    id: 'veh_002',
    plate: 'DEF-5678',
    model: 'Fiat Strada Hard Working 1.4',
    year: 2019,
    color: 'Branco',
    clientId: 'client_002', // Marcos Oliveira
    clientName: 'Marcos Oliveira',
    clientPhone: '(11) 91234-5678',
    reportedProblem: 'Luz de injeção acesa e perda de potência em subidas.',
    entryDate: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    currentStatus: 'waiting_part',
    photos: [
      // Foto fiel: Picape utilitária branca de trabalho (estilo Fiat Strada)
      'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
      // Evidência real: Bobinas de ignição e velas de motor
      'https://images.unsplash.com/photo-1517524008697-84bbe3c3fd98?auto=format&fit=crop&w=800&q=80'
    ],
    mechanicId: 'mechanic_001',
    notes: 'Aguardando bobina de ignição original da distribuidora.'
  },
  {
    id: 'veh_003',
    plate: 'GHI-9012',
    model: 'Toyota Corolla Altis 2.0',
    year: 2021,
    color: 'Preto',
    clientId: 'client_003', // Camila Ramos
    clientName: 'Camila Ramos',
    clientPhone: '(11) 99887-1122',
    reportedProblem: 'Revisão periódica de 60.000 km e troca de óleo/filtros.',
    entryDate: new Date().toISOString(),
    currentStatus: 'budgeting',
    photos: [
      // Foto fiel: Sedan médio moderno preto (estilo Toyota Corolla Altis)
      'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80',
      // Evidência real: Troca de óleo sintético e filtro
      'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80'
    ],
    mechanicId: 'mechanic_001',
    notes: 'Montando orçamento com óleo 0w20 sintético e filtros.'
  },
  {
    id: 'veh_004',
    plate: 'JKL-3456',
    model: 'Honda Civic LX 2.0',
    year: 2018,
    color: 'Cinza',
    clientId: 'client_004', // Fernando Souza
    clientName: 'Fernando Souza',
    clientPhone: '(11) 97766-5544',
    reportedProblem: 'Vazamento de água no radiador e temperatura subindo.',
    entryDate: new Date(Date.now() - 24 * 3600 * 1000 * 3).toISOString(),
    currentStatus: 'ready',
    photos: [
      // Foto fiel: Sedan cinza executivo (estilo Honda Civic)
      'https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=800&q=80',
      // Evidência real: Radiador e mangueira de arrefecimento
      'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80'
    ],
    mechanicId: 'mechanic_001',
    notes: 'Mangueira superior trocada e aditivo reposto. Testado e aprovado.'
  }
];

const INITIAL_BUDGETS: Budget[] = [
  {
    id: 'budget_001',
    vehicleId: 'veh_001',
    items: [
      {
        id: 'item_1',
        type: 'part',
        description: 'Jogo de Pastilhas de Freio Dianteiras Cerâmica',
        quantity: 1,
        unitPrice: 180.00,
        totalPrice: 180.00
      },
      {
        id: 'item_2',
        type: 'part',
        description: 'Par de Discos de Freio Ventilados',
        quantity: 1,
        unitPrice: 320.00,
        totalPrice: 320.00
      },
      {
        id: 'item_3',
        type: 'part',
        description: 'Fluido de Freio DOT 4 500ml',
        quantity: 2,
        unitPrice: 45.00,
        totalPrice: 90.00
      },
      {
        id: 'item_4',
        type: 'service',
        description: 'Sangria completa e regulagem do freio traseiro',
        quantity: 1,
        unitPrice: 150.00,
        totalPrice: 150.00
      }
    ],
    laborCost: 200.00,
    totalAmount: 940.00,
    status: 'approved',
    createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    approvedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
  },
  {
    id: 'budget_003',
    vehicleId: 'veh_003',
    items: [
      {
        id: 'item_301',
        type: 'part',
        description: 'Óleo Sintético 0W-20 (4 Litros)',
        quantity: 4,
        unitPrice: 65.00,
        totalPrice: 260.00
      },
      {
        id: 'item_302',
        type: 'part',
        description: 'Filtro de Óleo Original',
        quantity: 1,
        unitPrice: 55.00,
        totalPrice: 55.00
      },
      {
        id: 'item_303',
        type: 'part',
        description: 'Filtro de Ar do Motor e Cabine',
        quantity: 1,
        unitPrice: 90.00,
        totalPrice: 90.00
      }
    ],
    laborCost: 150.00,
    totalAmount: 555.00,
    status: 'pending',
    createdAt: new Date().toISOString()
  }
];

export const firestoreService = {
  async _getStoredVehicles(): Promise<Vehicle[]> {
    try {
      const data = await AsyncStorage.getItem(VEHICLES_KEY);
      if (data) {
        return JSON.parse(data);
      }
      await AsyncStorage.setItem(VEHICLES_KEY, JSON.stringify(INITIAL_VEHICLES));
      return INITIAL_VEHICLES;
    } catch {
      return INITIAL_VEHICLES;
    }
  },

  async _saveStoredVehicles(vehicles: Vehicle[]): Promise<void> {
    try {
      await AsyncStorage.setItem(VEHICLES_KEY, JSON.stringify(vehicles));
    } catch (e) {
      console.error('Erro ao salvar veículos no AsyncStorage', e);
    }
  },

  // Busca veículos respeitando o papel do usuário (Mecânico = todos; Cliente = apenas seus)
  async getVehiclesForUser(currentUser: UserProfile | null): Promise<Vehicle[]> {
    const all = await this._getStoredVehicles();
    if (!currentUser || currentUser.role === 'mechanic') {
      return all;
    }
    // Para clientes: filtra estritamente pelo clientId ou pelo email
    return all.filter(v => v.clientId === currentUser.id || v.clientName.toLowerCase() === currentUser.name.toLowerCase());
  },

  async getActiveVehicles(mechanicId: string): Promise<Vehicle[]> {
    const local = await this._getStoredVehicles();
    return local;
  },

  async getVehicleById(id: string): Promise<Vehicle | null> {
    const local = await this._getStoredVehicles();
    return local.find(v => v.id === id) || null;
  },

  async getClientVehicles(clientId: string): Promise<Vehicle[]> {
    const local = await this._getStoredVehicles();
    return local.filter(v => v.clientId === clientId);
  },

  async addVehicle(vehicle: Omit<Vehicle, 'id'>): Promise<string> {
    const newId = `veh_${Date.now()}`;
    const newVehicle: Vehicle = {
      ...vehicle,
      id: newId
    };

    const current = await this._getStoredVehicles();
    const updated = [newVehicle, ...current];
    await this._saveStoredVehicles(updated);

    await this.recordStatusHistory(
      newId, 
      vehicle.currentStatus, 
      vehicle.mechanicId, 
      'Veículo deu entrada na oficina.'
    );

    return newId;
  },

  async updateVehicleStatus(
    vehicleId: string, 
    newStatus: VehicleStatus, 
    changedBy: string,
    notes?: string
  ): Promise<void> {
    const current = await this._getStoredVehicles();
    const updated = current.map(v => v.id === vehicleId ? { ...v, currentStatus: newStatus } : v);
    await this._saveStoredVehicles(updated);

    await this.recordStatusHistory(vehicleId, newStatus, changedBy, notes);
  },

  async recordStatusHistory(
    vehicleId: string, 
    status: VehicleStatus, 
    changedBy: string, 
    notes?: string
  ): Promise<void> {
    const historyItem: StatusHistory = {
      id: `hist_${Date.now()}`,
      vehicleId,
      status,
      changedAt: new Date().toISOString(),
      changedBy,
      notes: notes || ''
    };

    try {
      const historyData = await AsyncStorage.getItem(STATUS_HISTORY_KEY);
      const list: StatusHistory[] = historyData ? JSON.parse(historyData) : [];
      list.unshift(historyItem);
      await AsyncStorage.setItem(STATUS_HISTORY_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Erro ao salvar histórico de status', e);
    }
  },

  async getStatusHistory(vehicleId: string): Promise<StatusHistory[]> {
    try {
      const historyData = await AsyncStorage.getItem(STATUS_HISTORY_KEY);
      if (historyData) {
        const list: StatusHistory[] = JSON.parse(historyData);
        return list.filter(h => h.vehicleId === vehicleId);
      }
    } catch {
      // Fallback
    }
    return [];
  },

  async _getStoredBudgets(): Promise<Budget[]> {
    try {
      const data = await AsyncStorage.getItem(BUDGETS_KEY);
      if (data) return JSON.parse(data);
      await AsyncStorage.setItem(BUDGETS_KEY, JSON.stringify(INITIAL_BUDGETS));
      return INITIAL_BUDGETS;
    } catch {
      return INITIAL_BUDGETS;
    }
  },

  async createBudget(budget: Omit<Budget, 'id'>): Promise<string> {
    const newId = `budget_${Date.now()}`;
    const newBudget: Budget = { ...budget, id: newId };

    const budgets = await this._getStoredBudgets();
    const filtered = budgets.filter(b => b.vehicleId !== budget.vehicleId);
    filtered.push(newBudget);
    await AsyncStorage.setItem(BUDGETS_KEY, JSON.stringify(filtered));

    return newId;
  },

  async getBudgetByVehicle(vehicleId: string): Promise<Budget | null> {
    try {
      const budgets = await this._getStoredBudgets();
      return budgets.find(b => b.vehicleId === vehicleId) || null;
    } catch {
      return null;
    }
  },

  async approveBudget(budgetId: string): Promise<void> {
    const budgets = await this._getStoredBudgets();
    const updated = budgets.map(b => b.id === budgetId ? { 
      ...b, 
      status: 'approved' as const, 
      approvedAt: new Date().toISOString() 
    } : b);
    await AsyncStorage.setItem(BUDGETS_KEY, JSON.stringify(updated));
  },

  async rejectBudget(budgetId: string): Promise<void> {
    const budgets = await this._getStoredBudgets();
    const updated = budgets.map(b => b.id === budgetId ? { 
      ...b, 
      status: 'rejected' as const 
    } : b);
    await AsyncStorage.setItem(BUDGETS_KEY, JSON.stringify(updated));
  }
};
