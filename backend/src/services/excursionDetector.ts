import { PrismaClient, SensorReading, Cabinet, ExcursionSeverity, ExcursionStatus, ExcursionEvent } from '@prisma/client';
import { emitExcursion } from '../socket/socketServer';
import { sendAlert } from './alertService';
import winston from 'winston';

const prisma = new PrismaClient();
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.simple(),
  transports: [new winston.transports.Console()]
});

// Memory map to track ongoing excursions: cabinetId -> excursionId
const activeExcursions = new Map<string, string>();

const getSeverity = (deviation: number, durationMinutes: number): ExcursionSeverity => {
  if (deviation > 5 || durationMinutes > 60) return ExcursionSeverity.CRITICAL;
  if (deviation > 2 || durationMinutes > 30) return ExcursionSeverity.HIGH;
  if (deviation > 1 || durationMinutes > 15) return ExcursionSeverity.MEDIUM;
  return ExcursionSeverity.LOW;
};

const openExcursion = async (cabinet: Cabinet, reading: SensorReading, severity: ExcursionSeverity) => {
  const excursion = await prisma.excursionEvent.create({
    data: {
      cabinetId: cabinet.id,
      startAt: reading.recordedAt,
      maxTemp: reading.temperature,
      minTemp: reading.temperature,
      maxHumidity: reading.humidity,
      minHumidity: reading.humidity,
      severity,
      status: ExcursionStatus.OPEN
    }
  });
  activeExcursions.set(cabinet.id, excursion.id);
  emitExcursion(excursion);
  await sendAlert(excursion, cabinet, severity);
  logger.info(`Opened new excursion for cabinet ${cabinet.name}: ${excursion.id}`);
  return excursion;
};

const updateExcursion = async (excursionId: string, reading: SensorReading, severity: ExcursionSeverity) => {
  const excursion = await prisma.excursionEvent.findUnique({ where: { id: excursionId } });
  if (!excursion) return;

  const durationMinutes = Math.floor((reading.recordedAt.getTime() - excursion.startAt.getTime()) / 60000);
  
  const updated = await prisma.excursionEvent.update({
    where: { id: excursionId },
    data: {
      maxTemp: Math.max(excursion.maxTemp ?? reading.temperature, reading.temperature),
      minTemp: Math.min(excursion.minTemp ?? reading.temperature, reading.temperature),
      maxHumidity: reading.humidity ? Math.max(excursion.maxHumidity ?? reading.humidity, reading.humidity) : excursion.maxHumidity,
      minHumidity: reading.humidity ? Math.min(excursion.minHumidity ?? reading.humidity, reading.humidity) : excursion.minHumidity,
      severity: severity === ExcursionSeverity.CRITICAL ? ExcursionSeverity.CRITICAL : (excursion.severity === ExcursionSeverity.CRITICAL ? ExcursionSeverity.CRITICAL : severity),
      durationMinutes
    }
  });
  emitExcursion(updated);
};

const closeExcursion = async (excursionId: string, reading: SensorReading) => {
  const excursion = await prisma.excursionEvent.findUnique({ where: { id: excursionId } });
  if (!excursion) return;
  
  const durationMinutes = Math.floor((reading.recordedAt.getTime() - excursion.startAt.getTime()) / 60000);
  
  const updated = await prisma.excursionEvent.update({
    where: { id: excursionId },
    data: {
      endAt: reading.recordedAt,
      durationMinutes
      // status stays OPEN or goes to RESOLVED depending on workflow, we'll keep it OPEN until resolved by user
    }
  });
  
  const cabinetId = updated.cabinetId;
  activeExcursions.delete(cabinetId);
  emitExcursion(updated);
  logger.info(`Closed excursion condition for cabinet ${cabinetId}: ${excursionId}`);
};

export const detectExcursion = async (reading: SensorReading, cabinet: Cabinet) => {
  const isOutOfRange = reading.temperature > cabinet.tempMax || reading.temperature < cabinet.tempMin ||
    (reading.humidity !== null && cabinet.humidityMax !== null && reading.humidity > cabinet.humidityMax) ||
    (reading.humidity !== null && cabinet.humidityMin !== null && reading.humidity < cabinet.humidityMin);

  let tempDeviation = 0;
  if (reading.temperature > cabinet.tempMax) tempDeviation = reading.temperature - cabinet.tempMax;
  if (reading.temperature < cabinet.tempMin) tempDeviation = cabinet.tempMin - reading.temperature;

  const activeId = activeExcursions.get(cabinet.id);

  if (isOutOfRange) {
    if (activeId) {
      // ongoing
      const excursion = await prisma.excursionEvent.findUnique({ where: { id: activeId } });
      if (excursion) {
        const durationMinutes = Math.floor((reading.recordedAt.getTime() - excursion.startAt.getTime()) / 60000);
        const severity = getSeverity(tempDeviation, durationMinutes);
        await updateExcursion(activeId, reading, severity);
      }
    } else {
      // new
      const severity = getSeverity(tempDeviation, 0);
      await openExcursion(cabinet, reading, severity);
    }
  } else {
    if (activeId) {
      // back in range
      await closeExcursion(activeId, reading);
    }
  }
};
