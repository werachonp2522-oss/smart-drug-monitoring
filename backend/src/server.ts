import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import http from 'http';
import { config } from './config';
import { initSocket } from './socket/socketServer';
import authRoutes from './routes/auth';
import cabinetRoutes from './routes/cabinets';
import readingRoutes from './routes/readings';
import excursionRoutes from './routes/excursions';
import auditRoutes from './routes/audit';
import dashboardRoutes from './routes/dashboard';
import userRoutes from './routes/users';
import { subscribeToReadings } from './mqtt/subscriber';
import { startSimulator } from './simulator/sensorSimulator';
import { startCronJobs } from './services/cronService';
import { PrismaClient } from '@prisma/client';
import winston from 'winston';

const prisma = new PrismaClient();
const app = express();
const server = http.createServer(app);

// Logger setup
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console()
  ]
});

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

app.use('/api/auth', authRoutes);
app.use('/api/cabinets', cabinetRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/excursions', excursionRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error(err.stack);
  res.status(500).json({ success: false, error: 'Internal Server Error' });
});

async function startServer() {
  try {
    // Run migrations conceptually, here we just connect Prisma
    await prisma.$connect();
    logger.info('Database connected successfully.');

    initSocket(server);
    logger.info('Socket.io initialized.');

    await subscribeToReadings();
    logger.info('MQTT subscriber started.');

    if (config.enableSimulator) {
      startSimulator();
      logger.info('Sensor simulator started.');
    }

    startCronJobs();
    logger.info('Background cron schedulers started.');

    server.listen(config.port, () => {
      logger.info(`Server is running on port ${config.port}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle shutdown gracefully
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  await prisma.$disconnect();
  server.close(() => {
    logger.info('Process terminated');
  });
});

startServer();
