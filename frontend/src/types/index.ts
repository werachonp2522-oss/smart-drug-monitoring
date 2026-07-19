export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'PHARMACIST' | 'USER';
  organization?: any;
}

export interface Cabinet {
  id: string;
  name: string;
  location: string;
  type: 'ROOM' | 'REFRIGERATED' | 'FROZEN';
  status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'OFFLINE';
  minTemp: number;
  maxTemp: number;
  minHumidity?: number;
  maxHumidity?: number;
  lastReading?: SensorReading;
  recentReadings?: SensorReading[];
  deviceId?: string;
  calibrationDueDate?: string;
  storageType?: string;
  tempMin?: number;
  tempMax?: number;
}

export interface SensorReading {
  id: string;
  cabinetId: string;
  temperature: number;
  humidity: number;
  timestamp: string;
}

export interface ExcursionEvent {
  id: string;
  cabinetId: string;
  cabinet?: Cabinet;
  startTime: string;
  endTime?: string;
  maxTemperature: number;
  severity: 'WARNING' | 'CRITICAL';
  status: 'OPEN' | 'RESOLVED';
  resolvedBy?: string;
  correctiveAction?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  changes: any;
  ipAddress: string;
  hash: string;
}

export interface AlertConfig {
  id: string;
  cabinetId: string;
  lineNotifyToken?: string;
  telegramChatId?: string;
  emailAlerts?: boolean;
}

export interface DashboardSummary {
  total: number;
  normal: number;
  warning: number;
  critical: number;
  offline: number;
}
