import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import {
  listItems, addItems, deleteItems, clearItems, refreshItems,
} from '../controllers/analysisController.js';

const router = Router();

router.get('/', asyncHandler(listItems));               // GET    /api/analysis
router.post('/', asyncHandler(addItems));               // POST   /api/analysis          { ids }
router.post('/remove', asyncHandler(deleteItems));      // POST   /api/analysis/remove   { ids }
router.post('/refresh', asyncHandler(refreshItems));    // POST   /api/analysis/refresh
router.delete('/', asyncHandler(clearItems));           // DELETE /api/analysis

export default router;
