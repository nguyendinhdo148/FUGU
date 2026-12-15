import multer from "multer";
import { env } from "../config/env.js";

export const notFound = (req, res) => {
  res.status(404).json({ message: `Not found: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.message || "Server error";

  if (err instanceof multer.MulterError) {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File quá lớn (ảnh tối đa 10MB, video tối đa 100MB)"
        : err.code === "LIMIT_FILE_COUNT"
        ? "Too many files"
        : err.message;
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid id";
  } else if (err.code === 11000) {
    status = 409;
    message = `Already exists: ${Object.keys(err.keyValue || {}).join(", ")}`;
  } else if (err.name === "ValidationError") {
    status = 400;
  }

  if (status >= 500) console.error(err);

  res.status(status).json({
    message: status >= 500 && env.isProd ? "Server error" : message,
    ...(err.details ? { details: err.details } : {}),
  });
};
