-- Index on recordedAt for time-series queries
CREATE INDEX IF NOT EXISTS idx_sensor_readings_cabinet_time ON "SensorReading" ("cabinetId", "recordedAt" DESC);
CREATE INDEX IF NOT EXISTS idx_excursion_status ON "ExcursionEvent" ("status", "cabinetId");
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON "AuditLog" ("timestamp" DESC);
