// All /api/* routes are registered here.
import { Router } from 'express';
import testRoutes from './testRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import driveRoutes from './driveRoutes.js';
import analysisRoutes from './analysisRoutes.js';
import reportRoutes from './reportRoutes.js';

const router = Router();

router.use('/test', testRoutes);           // GET /api/test
router.use('/dashboard', dashboardRoutes); // GET /api/dashboard/summary
router.use('/drive', driveRoutes);         // /api/drive/*
router.use('/analysis', analysisRoutes);   // /api/analysis/*
router.use('/reports', reportRoutes);      // /api/reports/*

export default router;
