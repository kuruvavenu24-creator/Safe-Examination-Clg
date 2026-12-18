import type { Request, Response } from 'express';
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
