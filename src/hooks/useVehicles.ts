import { useState, useEffect, useCallback } from 'react';
import { firestoreService } from '../services/firestoreService';
import { Vehicle, VehicleStatus, UserProfile } from '../types';

export const useVehicles = (currentUser: UserProfile | null) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedStatus, setSelectedStatus] = useState<VehicleStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const applyFilters = useCallback((
    data: Vehicle[],
    status: VehicleStatus | 'all',
    query: string
  ) => {
    let result = [...data];
    if (status !== 'all') {
      result = result.filter(v => v.currentStatus === status);
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(v =>
        v.plate.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.clientName.toLowerCase().includes(q)
      );
    }
    setFilteredVehicles(result);
  }, []);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Carrega veículos estritamente de acordo com o usuário logado
      const data = await firestoreService.getVehiclesForUser(currentUser);
      setVehicles(data);
      applyFilters(data, selectedStatus, searchQuery);
    } catch (err) {
      setError('Erro ao carregar veículos');
    } finally {
      setLoading(false);
    }
  }, [currentUser, selectedStatus, searchQuery, applyFilters]);

  useEffect(() => {
    loadVehicles();

    // Escuta atualizações em tempo real no Firebase Firestore quando configurado
    const unsubscribe = firestoreService.subscribeToVehicles(currentUser, (liveData) => {
      setVehicles(liveData);
      applyFilters(liveData, selectedStatus, searchQuery);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    applyFilters(vehicles, selectedStatus, searchQuery);
  }, [selectedStatus, searchQuery, vehicles, applyFilters]);

  return { 
    vehicles: filteredVehicles, 
    allVehicles: vehicles,
    loading, 
    error, 
    refetch: loadVehicles,
    selectedStatus,
    setSelectedStatus,
    searchQuery,
    setSearchQuery
  };
};
