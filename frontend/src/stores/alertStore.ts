import { create } from 'zustand';

export interface Alert {
  id: string;
  cabinetId: string;
  cabinetName: string;
  temperature: number;
  severity: 'WARNING' | 'CRITICAL';
  timestamp: string;
  message?: string;
}

interface AlertState {
  activeAlerts: Alert[];
  addAlert: (alert: Alert) => void;
  dismissAlert: (id: string) => void;
  clearAll: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  activeAlerts: [],
  addAlert: (alert) => set((state) => {
    const exists = state.activeAlerts.find(a => a.id === alert.id);
    if (exists) return state;
    
    if (Notification.permission === 'granted') {
      new Notification(`Excursion Alert: ${alert.cabinetName}`, {
        body: `Temp: ${alert.temperature}°C (${alert.severity})`,
        icon: '/favicon.ico'
      });
    }

    return { activeAlerts: [...state.activeAlerts, alert] };
  }),
  dismissAlert: (id) => set((state) => ({
    activeAlerts: state.activeAlerts.filter((a) => a.id !== id)
  })),
  clearAll: () => set({ activeAlerts: [] })
}));

if (typeof window !== 'undefined' && 'Notification' in window) {
  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }
}
