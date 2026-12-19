export const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${err.message}`, {
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  if (err.code === 'P2002') {
    return res.status(409).json({
      error: 'A record with that value already exists.',
      field: err.meta?.target,
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Record not found.' });
  }

  if (err.name === 'PrismaClientInitializationError') {
    return res.status(503).json({
      error: 'Database is not connected. Configure DATABASE_URL in .env and push the Prisma schema.',
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large. Max size is 5MB.' });
  }

  if (err.type === 'validation') {
    return res.status(400).json({ error: err.message, details: err.details });
  }

  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode === 500
      ? process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message
      : err.message;

  res.status(statusCode).json({ error: message });
};
