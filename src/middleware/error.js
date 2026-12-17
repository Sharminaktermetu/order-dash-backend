function send(res, status, message) {
  // `message` is included alongside `error` so frontends reading either field work
  return res.status(status).json({ error: message, message });
}

export function notFound(req, res) {
  return send(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err.name === "ValidationError") {
    const first = Object.values(err.errors)[0];
    return send(res, 400, first ? first.message : "Validation failed");
  }
  if (err.name === "CastError") {
    return send(res, 400, "Invalid id");
  }
  if (err.code === 11000) {
    return send(res, 409, "Duplicate value — a record with this key already exists");
  }
  const status = err.status || 500;
  if (status >= 500) console.error("[error]", err);
  return send(res, status, err.message || "Internal server error");
}
