import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';

let io: Server;

export const initSocket = (httpServer: HttpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: '*', // Set to actual origin in production
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);
    
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const emitReading = (reading: any) => {
  if (io) {
    io.emit('reading', reading);
  }
};

export const emitExcursion = (excursion: any) => {
  if (io) {
    io.emit('excursion', excursion);
  }
};

export const emitAlert = (alert: any) => {
  if (io) {
    io.emit('alert', alert);
  }
};
