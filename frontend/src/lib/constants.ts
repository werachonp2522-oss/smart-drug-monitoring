export const TEMP_LIMITS = {
  ROOM: { min: 15, max: 25 },
  REFRIGERATED: { min: 2, max: 8 },
  FROZEN: { min: -25, max: -15 },
};

export const SEVERITY_COLORS = {
  NORMAL: 'var(--success-color)',
  WARNING: 'var(--warning-color)',
  CRITICAL: 'var(--critical-color)',
  OFFLINE: 'var(--muted-color)',
};

export const STATUS_LABELS = {
  NORMAL: 'ปกติ',
  WARNING: 'แจ้งเตือน',
  CRITICAL: 'วิกฤต',
  OFFLINE: 'ออฟไลน์',
};

export const STORAGE_TYPE_LABELS = {
  ROOM: 'อุณหภูมิห้อง (Room Temp)',
  REFRIGERATED: 'ตู้เย็น (Refrigerated)',
  FROZEN: 'ช่องแช่แข็ง (Frozen)',
};
