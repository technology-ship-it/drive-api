import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import {
  startAuth, handleCallback, getStatus, getFiles, getHomeFiles, getFileThumbnail, disconnect,
} from '../controllers/driveController.js';

const router = Router();

router.get('/auth', asyncHandler(startAuth));                       // GET  /api/drive/auth
router.get('/callback', asyncHandler(handleCallback));              // GET  /api/drive/callback
router.get('/status', asyncHandler(getStatus));                     // GET  /api/drive/status
router.get('/home', asyncHandler(getHomeFiles));                    // GET  /api/drive/home
router.get('/files', asyncHandler(getFiles));                       // GET  /api/drive/files
router.get('/thumbnail/:fileId', asyncHandler(getFileThumbnail));   // GET  /api/drive/thumbnail/:id
router.post('/disconnect', asyncHandler(disconnect));               // POST /api/drive/disconnect

export default router;
