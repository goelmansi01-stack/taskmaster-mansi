function notFound(req, res, _next) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

function errorHandler(err, _req, res, _next) {
  if (err.name === "MulterError") {
    return res.status(400).json({
      message: err.message
    });
  }

  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    message: err.message || "Internal server error",
    details: err.details || undefined
  });
}

module.exports = {
  notFound,
  errorHandler
};
