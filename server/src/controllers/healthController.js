import { getDbStatus } from '../config/db.js';

// GET /health
export const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Company AI Backend is running',
    environment: process.env.NODE_ENV || 'development',
    database: getDbStatus(),
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
