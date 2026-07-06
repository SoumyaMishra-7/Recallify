export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const status = error.name === "ValidationError" ? 422 : 500;

  if (status === 500) {
    console.error(error);
  }

  return res.status(status).json({
    message: status === 500 ? "Internal server error." : error.message,
  });
}
