import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { getDashboardSummary } from '../controllers/dashboardController.js';

const router = Router();

router.get('/summary', asyncHandler(getDashboardSummary));

export default router;
