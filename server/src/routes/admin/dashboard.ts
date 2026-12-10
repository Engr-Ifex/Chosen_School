/**
 * Admin dashboard — API_SPEC §4.1. Behind the session guard in `app.ts`.
 * Read-only, and private: `no-store`.
 */

import { Router } from 'express';
import { dashboardSummary } from '../../services/dashboard.js';

export function adminDashboardRouter(): Router {
  const router = Router();
  router.get('/dashboard', async (_req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(200).json(await dashboardSummary());
  });
  return router;
}
