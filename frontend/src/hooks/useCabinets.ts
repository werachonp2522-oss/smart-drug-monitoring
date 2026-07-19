import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { Cabinet } from '../types';

export const getCabinetStatus = (
  lastReading: { timestamp: string; temperature: number } | undefined,
  minTemp: number,
  maxTemp: number
): 'NORMAL' | 'WARNING' | 'CRITICAL' | 'OFFLINE' => {
  if (!lastReading) {
    return 'OFFLINE';
  }
  const lastReadingTime = new Date(lastReading.timestamp).getTime();
  const now = new Date().getTime();
  const diffMinutes = (now - lastReadingTime) / (1000 * 60);
  if (diffMinutes > 5) {
    return 'OFFLINE';
  }
  const temp = lastReading.temperature;
  if (temp < minTemp || temp > maxTemp) {
    const deviation = Math.abs(temp < minTemp ? minTemp - temp : temp - maxTemp);
    if (deviation >= 5) {
      return 'CRITICAL';
    }
    return 'WARNING';
  }
  return 'NORMAL';
};

export const useCabinets = () => {
  return useQuery({
    queryKey: ['cabinets'],
    queryFn: async (): Promise<Cabinet[]> => {
      const { data } = await api.get('/cabinets');
      return data.data.map((c: any) => {
        const lastReading = c.readings && c.readings[0] ? {
          id: c.readings[0].id,
          cabinetId: c.readings[0].cabinetId,
          temperature: c.readings[0].temperature,
          humidity: c.readings[0].humidity,
          timestamp: c.readings[0].recordedAt,
        } : undefined;

        const status = getCabinetStatus(lastReading, c.tempMin, c.tempMax);

        return {
          id: c.id,
          name: c.name,
          location: c.location,
          type: c.storageType === 'ROOM_TEMP' ? 'ROOM' : c.storageType,
          status,
          minTemp: c.tempMin,
          maxTemp: c.tempMax,
          minHumidity: c.humidityMin,
          maxHumidity: c.humidityMax,
          deviceId: c.deviceId,
          calibrationDueDate: c.calibrationDueDate,
          lastReading,
        };
      });
    },
    refetchInterval: 30000,
  });
};
