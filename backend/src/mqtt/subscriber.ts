import mqtt from 'mqtt';
import { PrismaClient } from '@prisma/client';
import { config } from '../config';
import { emitReading } from '../socket/socketServer';
import { detectExcursion } from '../services/excursionDetector';
import winston from 'winston';

const prisma = new PrismaClient();
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.simple(),
  transports: [new winston.transports.Console()]
});

export const subscribeToReadings = async () => {
  const client = mqtt.connect(config.mqttBrokerUrl);

  client.on('connect', () => {
    logger.info('Connected to MQTT Broker');
    client.subscribe('cabinet/+/readings', (err) => {
      if (err) {
        logger.error('MQTT subscribe error:', err);
      } else {
        logger.info('Subscribed to cabinet/+/readings');
      }
    });
  });

  client.on('message', async (topic, message) => {
    try {
      const payload = JSON.parse(message.toString());
      const { temperature, humidity, deviceId } = payload;
      
      const cabinet = await prisma.cabinet.findUnique({
        where: { deviceId }
      });

      if (!cabinet || cabinet.status !== 'ACTIVE') return;

      const reading = await prisma.sensorReading.create({
        data: {
          cabinetId: cabinet.id,
          temperature,
          humidity,
          recordedAt: new Date()
        }
      });

      emitReading(reading);
      await detectExcursion(reading, cabinet);
    } catch (error) {
      logger.error('Error processing MQTT message:', error);
    }
  });

  client.on('error', (err) => {
    logger.error('MQTT Client Error:', err);
  });
};
