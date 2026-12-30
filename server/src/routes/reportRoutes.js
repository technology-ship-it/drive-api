import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { getDriveReportHandler } from '../controllers/reportController.js';

const router = Router();

router.get('/drive', asyncHandler(getDriveReportHandler)); // GET /api/reports/drive

export default router;
