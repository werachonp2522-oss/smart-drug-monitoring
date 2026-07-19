import mqtt from 'mqtt';
import { PrismaClient, Cabinet } from '@prisma/client';
import { config } from '../config';
import winston from 'winston';

const prisma = new PrismaClient();
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.simple(),
  transports: [new winston.transports.Console()]
});

const generateReading = (cabinet: Cabinet) => {
  let baseTemp = 0;
  let noise = (Math.random() - 0.5) * 2; // -1 to 1
  let isExcursion = Math.random() < 0.05;

  if (cabinet.storageType === 'ROOM_TEMP') {
    baseTemp = 22;
  } else if (cabinet.storageType === 'REFRIGERATED') {
    baseTemp = 5;
  } else if (cabinet.storageType === 'FROZEN') {
    baseTemp = -20;
  }

  let temperature = baseTemp + noise;
  if (isExcursion) {
    temperature += (Math.random() > 0.5 ? 10 : -10); // push out of bounds
  }

  let humidity = 50 + (Math.random() - 0.5) * 10;

  return {
    deviceId: cabinet.deviceId,
    temperature: parseFloat(temperature.toFixed(2)),
    humidity: parseFloat(humidity.toFixed(2))
  };
};

export const startSimulator = () => {
  const client = mqtt.connect(config.mqttBrokerUrl);

  client.on('connect', () => {
    logger.info('Simulator connected to MQTT Broker');

    setInterval(async () => {
      try {
        const cabinets = await prisma.cabinet.findMany({
          where: { status: 'ACTIVE' }
        });

        for (const cabinet of cabinets) {
          const payload = generateReading(cabinet);
          const topic = `cabinet/${cabinet.id}/readings`;
          client.publish(topic, JSON.stringify(payload));
          logger.info(`Simulator published to ${topic}: ${JSON.stringify(payload)}`);
        }
      } catch (error) {
        logger.error('Simulator error:', error);
      }
    }, config.simulatorIntervalMs);
  });
};
