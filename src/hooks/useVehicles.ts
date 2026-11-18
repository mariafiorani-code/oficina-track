import { useState, useEffect, useCallback } from 'react';
import { firestoreService } from '../services/firestoreService';
import { Vehicle, VehicleStatus } from '../types';

export const useVehicles = (mechanicId: string = 'mechanic_001') => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [selectedStatus, setSelectedStatus] = useState<VehicleStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await firestoreService.getActiveVehicles(mechanicId);
      setVehicles(data);
      applyFilters(data, selectedStatus, searchQuery);
    } catch (err) {
      setError('Erro ao carregar veículos');
    } finally {
      setLoading(false);
    }
  }, [mechanicId, selectedStatus, searchQuery]);

  const applyFilters = (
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
  };

  useEffect(() => {
    loadVehicles();
  }, [mechanicId]);

  useEffect(() => {
    applyFilters(vehicles, selectedStatus, searchQuery);
  }, [selectedStatus, searchQuery, vehicles]);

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
