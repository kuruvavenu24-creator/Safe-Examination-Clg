import type { Request, Response } from 'express';
import { checkDatabaseConnection } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export function getHealth(_req: Request, res: Response) {
  return sendSuccess(
    res,
    {
      status: 'ok',
      service: 'safeexam-backend',
      environment: process.env.NODE_ENV ?? 'development',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    'Service healthy'
  );
}

export async function getDatabaseHealth(
  _req: Request,
  res: Response,
  checker: () => Promise<boolean> = checkDatabaseConnection
) {
  const connected = await checker();
  if (!connected) {
    throw new ApiError(503, 'DATABASE_UNAVAILABLE', 'Database connection check failed');
  }

  return sendSuccess(
    res,
    {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    },
    'Database healthy'
  );
}
