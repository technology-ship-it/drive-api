// Central error handler: every error ends up here and is
// returned to the client as JSON.
import env from '../config/env.js';

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  // 4xx = the request was refused (e.g. not connected): a short warning is enough.
  if (statusCode >= 500) console.error(`❌ [${req.method} ${req.originalUrl}] ${err.message}`);
  else console.warn(`⚠️  [${statusCode} ${req.method} ${req.originalUrl}] ${err.message}`);

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    // Only show the stack trace while developing.
    ...(env.NODE_ENV === 'development' && statusCode >= 500 && { stack: err.stack }),
  });
};

export default errorHandler;
