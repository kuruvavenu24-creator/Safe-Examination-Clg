import http from 'node:http';
import 'dotenv/config';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { disconnectDatabase } from './config/prisma.js';

const env = getEnv();
const app = createApp({ corsOrigin: env.CORS_ORIGIN });
const httpServer = http.createServer(app);

export const io = new SocketIOServer(httpServer, {
  cors: {
    origin: env.CORS_ORIGIN,
    credentials: true,
  },
});

io.on('connection', (socket) => {
  socket.on('disconnect', () => {
    // Scoped authentication and room membership will be enforced in Phase 3/6/8.
  });
});

httpServer.listen(env.PORT, () => {
  console.log(`[SafeExam] Backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

function shutdown(signal: string) {
  console.log(`[SafeExam] Received ${signal}, shutting down gracefully...`);
  io.close();
  httpServer.close(() => {
    void disconnectDatabase().finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
