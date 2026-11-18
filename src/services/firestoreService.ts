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
import { Vehicle, VehicleStatus, Budget, StatusHistory } from '../types';

const VEHICLES_KEY = '@oficina_track_vehicles';
const STATUS_HISTORY_KEY = '@oficina_track_status_history';
const BUDGETS_KEY = '@oficina_track_budgets';

// Dados iniciais representativos da Oficina do Carlos para testes e demonstração imediata
const INITIAL_VEHICLES: Vehicle[] = [
  {
    id: 'veh_001',
    plate: 'ABC-1234',
    model: 'Volkswagen Gol 1.6 MSI',
    year: 2015,
    color: 'Prata',
    clientId: 'client_001',
    clientName: 'Roberto Silva',
    clientPhone: '(11) 98765-4321',
    reportedProblem: 'Barulho metálico na frenagem e pedal vibrando ao pisar forte.',
    entryDate: new Date(Date.now() - 24 * 3600 * 1000 * 2).toISOString(),
    currentStatus: 'repairing',
    photos: [
      'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=800&q=80',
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
    clientId: 'client_002',
    clientName: 'Marcos Oliveira',
    clientPhone: '(11) 91234-5678',
    reportedProblem: 'Luz de injeção acesa e perda de potência em subidas.',
    entryDate: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    currentStatus: 'waiting_part',
    photos: [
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
    clientId: 'client_003',
    clientName: 'Dra. Camila Ramos',
    clientPhone: '(11) 99887-1122',
    reportedProblem: 'Revisão periódica de 60.000 km e troca de óleo/filtros.',
    entryDate: new Date().toISOString(),
    currentStatus: 'budgeting',
    photos: [
      'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80'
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
    clientId: 'client_004',
    clientName: 'Fernando Souza',
    clientPhone: '(11) 97766-5544',
    reportedProblem: 'Vazamento de água no radiador.',
    entryDate: new Date(Date.now() - 24 * 3600 * 1000 * 3).toISOString(),
    currentStatus: 'ready',
    photos: [
      'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&w=800&q=80'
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
  // Helper interno para carregar do cache local
  async _getStoredVehicles(): Promise<Vehicle[]> {
    try {
      const data = await AsyncStorage.getItem(VEHICLES_KEY);
      if (data) {
        return JSON.parse(data);
      }
      // Se não existir, inicializa com o dataset de demonstração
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

  // === VEÍCULOS ===
  async getActiveVehicles(mechanicId: string): Promise<Vehicle[]> {
    try {
      // Tenta Firebase Firestore
      const q = query(
        collection(db, 'vehicles'),
        where('mechanicId', '==', mechanicId),
        where('currentStatus', '!=', 'delivered'),
        orderBy('entryDate', 'desc')
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vehicle));
      }
    } catch {
      // Fallback transparente para cache local / offline
    }
    const local = await this._getStoredVehicles();
    return local.filter(v => v.mechanicId === mechanicId || !mechanicId);
  },

  async getVehicleById(id: string): Promise<Vehicle | null> {
    try {
      const snapshot = await getDocs(query(collection(db, 'vehicles'), where('__name__', '==', id)));
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0];
        return { id: docSnap.id, ...docSnap.data() } as Vehicle;
      }
    } catch {
      // Fallback
    }
    const local = await this._getStoredVehicles();
    return local.find(v => v.id === id) || null;
  },

  async getClientVehicles(clientId: string): Promise<Vehicle[]> {
    try {
      const q = query(
        collection(db, 'vehicles'),
        where('clientId', '==', clientId),
        orderBy('entryDate', 'desc')
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Vehicle));
      }
    } catch {
      // Fallback
    }
    const local = await this._getStoredVehicles();
    return local.filter(v => v.clientId === clientId || clientId === 'all');
  },

  async addVehicle(vehicle: Omit<Vehicle, 'id'>): Promise<string> {
    const newId = `veh_${Date.now()}`;
    const newVehicle: Vehicle = {
      ...vehicle,
      id: newId
    };

    try {
      await addDoc(collection(db, 'vehicles'), vehicle);
    } catch {
      // Fallback
    }

    const current = await this._getStoredVehicles();
    const updated = [newVehicle, ...current];
    await this._saveStoredVehicles(updated);

    // Registra entrada no histórico
    await this.recordStatusHistory(
      newId, 
      vehicle.currentStatus, 
      vehicle.mechanicId, 
      'Veículo deu entrada na oficina.'
    );

    return newId;
  },

  // === STATUS ===
  async updateVehicleStatus(
    vehicleId: string, 
    newStatus: VehicleStatus, 
    changedBy: string,
    notes?: string
  ): Promise<void> {
    try {
      const vehicleRef = doc(db, 'vehicles', vehicleId);
      await updateDoc(vehicleRef, { 
        currentStatus: newStatus,
        updatedAt: serverTimestamp()
      });
    } catch {
      // Fallback
    }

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

  // === ORÇAMENTOS ===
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

    try {
      await addDoc(collection(db, 'budgets'), budget);
    } catch {
      // Fallback
    }

    const budgets = await this._getStoredBudgets();
    // Substitui se já existia para esse veículo ou adiciona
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
    try {
      const docRef = doc(db, 'budgets', budgetId);
      await updateDoc(docRef, { 
        status: 'approved',
        approvedAt: serverTimestamp()
      });
    } catch {
      // Fallback
    }

    const budgets = await this._getStoredBudgets();
    const updated = budgets.map(b => b.id === budgetId ? { 
      ...b, 
      status: 'approved' as const, 
      approvedAt: new Date().toISOString() 
    } : b);
    await AsyncStorage.setItem(BUDGETS_KEY, JSON.stringify(updated));
  },

  async rejectBudget(budgetId: string): Promise<void> {
    try {
      const docRef = doc(db, 'budgets', budgetId);
      await updateDoc(docRef, { status: 'rejected' });
    } catch {
      // Fallback
    }

    const budgets = await this._getStoredBudgets();
    const updated = budgets.map(b => b.id === budgetId ? { 
      ...b, 
      status: 'rejected' as const 
    } : b);
    await AsyncStorage.setItem(BUDGETS_KEY, JSON.stringify(updated));
  }
};
