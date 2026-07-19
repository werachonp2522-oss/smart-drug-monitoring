import { useEffect, useState } from 'react';
import { getSocket } from '../lib/socket';
import { useAuthStore } from '../stores/authStore';
import { useAlertStore } from '../stores/alertStore';
import { SensorReading } from '../types';

export const useSocket = () => {
  const { isAuthenticated } = useAuthStore();
  const addAlert = useAlertStore(state => state.addAlert);
  const [readings, setReadings] = useState<Record<string, SensorReading>>({});

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = getSocket();
    socket.connect();

    socket.on('new-reading', (reading: SensorReading) => {
      setReadings(prev => ({
        ...prev,
        [reading.cabinetId]: reading
      }));
    });

    socket.on('excursion-detected', (data: any) => {
      addAlert({
        id: data.id || Date.now().toString(),
        cabinetId: data.cabinetId,
        cabinetName: data.cabinetName || 'Unknown Cabinet',
        temperature: data.temperature,
        severity: data.severity,
        timestamp: new Date().toISOString()
      });
    });

    return () => {
      socket.off('new-reading');
      socket.off('excursion-detected');
      socket.disconnect();
    };
  }, [isAuthenticated, addAlert]);

  return { readings };
};
