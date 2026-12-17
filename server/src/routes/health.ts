import { Router } from 'express';
import { pool } from '../database/pool.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_request, response, next) => {
  try {
    await pool.query('SELECT 1');
    response.json({ data: { status: 'ok', database: 'ok' } });
  } catch (error) {
    next(error);
  }
});
