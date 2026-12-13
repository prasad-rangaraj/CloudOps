import mongoose from 'mongoose';
import env from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';

export const notFoundHandler = (req, res) => {
  return sendError(res, {
    statusCode: 404,
    message: `Route ${req.method} ${req.originalUrl} not found`,
    errorCode: 'ROUTE_NOT_FOUND',
  });
};

export const errorHandler = (err, _req, res, _next) => {
  if (err?.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errorCode: err.errorCode,
      details: err.details,
    });
  }

  if (err instanceof mongoose.Error.CastError) {
    return sendError(res, {
      statusCode: 400,
      message: `Invalid identifier for ${err.path}`,
      errorCode: 'INVALID_OBJECT_ID',
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, {
      statusCode: 400,
      message: details[0]?.message || 'Database validation error',
      errorCode: 'VALIDATION_ERROR',
      details,
    });
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyValue || err.keyPattern || {});
    return sendError(res, {
      statusCode: 409,
      message: `Duplicate value for ${fields.join(', ') || 'resource'}`,
      errorCode: 'CONFLICT',
    });
  }

  if (err?.name === 'MulterError') {
    return sendError(res, {
      statusCode: 400,
      message: err.message || 'File upload failed',
      errorCode: 'UPLOAD_ERROR',
    });
  }

  if (env.nodeEnv !== 'test') {
    console.error('[Error]', err);
  }

  return sendError(res, {
    statusCode: err.statusCode || 500,
    message: env.nodeEnv === 'production' ? 'Internal server error' : err.message || 'Internal server error',
    errorCode: 'INTERNAL_ERROR',
  });
};
