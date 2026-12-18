import http from 'node:http';
import 'dotenv/config';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';

const port = Number(process.env.PORT || 4000);
const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';

const app = createApp({ corsOrigin });
const httpServer = http.createServer(app);

export const io = new SocketIOServer(httpServer, {
  cors: {
    origin: corsOrigin,
    credentials: true,
  },
});

io.on('connection', (socket) => {
  socket.on('disconnect', () => {
    // Scoped authentication and room membership will be enforced in Phase 3/6/8.
  });
});

httpServer.listen(port, () => {
  console.log(`[SafeExam] Backend listening on http://localhost:${port}`);
});

function shutdown(signal: string) {
  console.log(`[SafeExam] Received ${signal}, shutting down gracefully...`);
  io.close();
  httpServer.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
