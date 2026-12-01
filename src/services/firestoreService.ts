import AsyncStorage from '@react-native-async-storage/async-storage';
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
  where,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebaseConfig';
import { storageService } from './storageService';
import { Vehicle, VehicleStatus, Budget, StatusHistory, UserProfile } from '../types';

const VEHICLES_KEY = '@oficina_track_vehicles_v3';
const STATUS_HISTORY_KEY = '@oficina_track_status_history';
const BUDGETS_KEY = '@oficina_track_budgets';

// Fotos focadas EXCLUSIVAMENTE em motor e peças internas mecânicas (1 foto por veículo)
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

const filterVehiclesByUser = (all: Vehicle[], currentUser: UserProfile | null): Vehicle[] => {
  if (!currentUser || currentUser.role === 'mechanic') {
    return all;
  }
  return all.filter(
    v =>
      v.clientId === currentUser.id ||
      v.clientName.toLowerCase() === currentUser.name.toLowerCase()
  );
};

let seedPromise: Promise<void> | null = null;

export const firestoreService = {
  // Semeia veículos e orçamentos iniciais no Firestore caso o banco ainda esteja vazio
  async ensureFirestoreSeeded(): Promise<void> {
    if (!isFirebaseConfigured) return;
    if (seedPromise) return seedPromise;

    seedPromise = (async () => {
      try {
        const snap = await getDocs(collection(db, 'vehicles'));
        if (snap.empty) {
          const batch = writeBatch(db);
          for (const v of INITIAL_VEHICLES) {
            batch.set(doc(db, 'vehicles', v.id), v);
          }
          for (const b of INITIAL_BUDGETS) {
            batch.set(doc(db, 'budgets', b.id), b);
          }
          await batch.commit();
        }
      } catch (error) {
        console.warn('Não foi possível semear dados iniciais no Firestore:', error);
      } finally {
        seedPromise = null;
      }
    })();

    return seedPromise;
  },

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
    if (isFirebaseConfigured) {
      try {
        await this.ensureFirestoreSeeded();
        const q = query(collection(db, 'vehicles'), orderBy('entryDate', 'desc'));
        const snap = await getDocs(q);
        const all = snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Vehicle, 'id'>) }));
        await this._saveStoredVehicles(all);
        return filterVehiclesByUser(all, currentUser);
      } catch (error) {
        console.warn('Firestore getVehiclesForUser fallback para cache local:', error);
      }
    }

    const local = await this._getStoredVehicles();
    return filterVehiclesByUser(local, currentUser);
  },

  // Escuta veículos em tempo real no Firestore (atualiza automaticamente entre aparelhos)
  subscribeToVehicles(
    currentUser: UserProfile | null,
    onUpdate: (vehicles: Vehicle[]) => void
  ): () => void {
    if (!isFirebaseConfigured) {
      return () => {};
    }

    const q = query(collection(db, 'vehicles'), orderBy('entryDate', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        if (snapshot.empty) return;
        const all = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Vehicle, 'id'>) }));
        this._saveStoredVehicles(all);
        onUpdate(filterVehiclesByUser(all, currentUser));
      },
      (error) => {
        console.warn('Erro no listener de veículos Firestore:', error);
      }
    );
  },

  async getActiveVehicles(_mechanicId: string): Promise<Vehicle[]> {
    return this.getVehiclesForUser(null);
  },

  async getVehicleById(id: string): Promise<Vehicle | null> {
    if (isFirebaseConfigured) {
      try {
        const snap = await getDoc(doc(db, 'vehicles', id));
        if (snap.exists()) {
          return { id: snap.id, ...(snap.data() as Omit<Vehicle, 'id'>) };
        }
      } catch (error) {
        console.warn('Firestore getVehicleById fallback local:', error);
      }
    }

    const local = await this._getStoredVehicles();
    return local.find(v => v.id === id) || null;
  },

  async getClientVehicles(clientId: string): Promise<Vehicle[]> {
    if (isFirebaseConfigured) {
      try {
        const q = query(collection(db, 'vehicles'), where('clientId', '==', clientId));
        const snap = await getDocs(q);
        return snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<Vehicle, 'id'>) }));
      } catch (error) {
        console.warn('Firestore getClientVehicles fallback local:', error);
      }
    }

    const local = await this._getStoredVehicles();
    return local.filter(v => v.clientId === clientId);
  },

  async addVehicle(vehicle: Omit<Vehicle, 'id'>): Promise<string> {
    const newId = `veh_${Date.now()}`;

    // Faz upload das fotos locais para o Firebase Storage antes de salvar no Firestore
    const uploadedPhotos = vehicle.photos?.length
      ? await storageService.uploadVehiclePhotos(newId, vehicle.photos)
      : [];

    const newVehicle: Vehicle = {
      ...vehicle,
      photos: uploadedPhotos,
      id: newId
    };

    const current = await this._getStoredVehicles();
    await this._saveStoredVehicles([newVehicle, ...current]);

    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'vehicles', newId), newVehicle);
      } catch (error) {
        console.warn('Erro ao salvar veículo no Firestore:', error);
      }
    }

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

    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'vehicles', vehicleId), { currentStatus: newStatus });
      } catch (error) {
        console.warn('Erro ao atualizar status no Firestore:', error);
      }
    }

    await this.recordStatusHistory(vehicleId, newStatus, changedBy, notes);
  },

  async updateVehiclePhoto(vehicleId: string, photoUri: string): Promise<string> {
    const storagePath = `vehicles/${vehicleId}/part_${Date.now()}.jpg`;
    const finalUri = await storageService.uploadImage(photoUri, storagePath);

    const current = await this._getStoredVehicles();
    const updated = current.map(v => v.id === vehicleId ? { ...v, photos: [finalUri] } : v);
    await this._saveStoredVehicles(updated);

    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'vehicles', vehicleId), { photos: [finalUri] });
      } catch (error) {
        console.warn('Erro ao atualizar foto no Firestore:', error);
      }
    }

    return finalUri;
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
      console.error('Erro ao salvar histórico de status local', e);
    }

    if (isFirebaseConfigured) {
      try {
        await setDoc(doc(db, 'statusHistory', historyItem.id), historyItem);
      } catch (error) {
        console.warn('Erro ao gravar histórico no Firestore:', error);
      }
    }
  },

  async getStatusHistory(vehicleId: string): Promise<StatusHistory[]> {
    if (isFirebaseConfigured) {
      try {
        const q = query(collection(db, 'statusHistory'), where('vehicleId', '==', vehicleId));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...(d.data() as Omit<StatusHistory, 'id'>) }));
        return list.sort((a, b) => b.changedAt.localeCompare(a.changedAt));
      } catch (error) {
        console.warn('Firestore getStatusHistory fallback local:', error);
      }
    }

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

    if (isFirebaseConfigured) {
      try {
        // Remove orçamentos anteriores do mesmo veículo no Firestore ou grava o novo
        const existingQ = query(collection(db, 'budgets'), where('vehicleId', '==', budget.vehicleId));
        const existingSnap = await getDocs(existingQ);
        const batch = writeBatch(db);
        existingSnap.docs.forEach(d => batch.delete(d.ref));
        batch.set(doc(db, 'budgets', newId), newBudget);
        await batch.commit();
      } catch (error) {
        console.warn('Erro ao salvar orçamento no Firestore:', error);
      }
    }

    return newId;
  },

  async getBudgetByVehicle(vehicleId: string): Promise<Budget | null> {
    if (isFirebaseConfigured) {
      try {
        await this.ensureFirestoreSeeded();
        const q = query(collection(db, 'budgets'), where('vehicleId', '==', vehicleId));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const docSnap = snap.docs[0];
          return { id: docSnap.id, ...(docSnap.data() as Omit<Budget, 'id'>) };
        }
      } catch (error) {
        console.warn('Firestore getBudgetByVehicle fallback local:', error);
      }
    }

    try {
      const budgets = await this._getStoredBudgets();
      return budgets.find(b => b.vehicleId === vehicleId) || null;
    } catch {
      return null;
    }
  },

  async approveBudget(budgetId: string): Promise<void> {
    const approvedAt = new Date().toISOString();
    const budgets = await this._getStoredBudgets();
    const updated = budgets.map(b =>
      b.id === budgetId ? { ...b, status: 'approved' as const, approvedAt } : b
    );
    await AsyncStorage.setItem(BUDGETS_KEY, JSON.stringify(updated));

    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'budgets', budgetId), {
          status: 'approved',
          approvedAt
        });
      } catch (error) {
        console.warn('Erro ao aprovar orçamento no Firestore:', error);
      }
    }
  },

  async rejectBudget(budgetId: string): Promise<void> {
    const budgets = await this._getStoredBudgets();
    const updated = budgets.map(b =>
      b.id === budgetId ? { ...b, status: 'rejected' as const } : b
    );
    await AsyncStorage.setItem(BUDGETS_KEY, JSON.stringify(updated));

    if (isFirebaseConfigured) {
      try {
        await updateDoc(doc(db, 'budgets', budgetId), {
          status: 'rejected'
        });
      } catch (error) {
        console.warn('Erro ao recusar orçamento no Firestore:', error);
      }
    }
  }
};
