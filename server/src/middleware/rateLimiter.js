import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

const createLimiter = ({ windowMs, maxProd, maxTest, message }) =>
  rateLimit({
    windowMs,
    max: env.nodeEnv === 'test' ? maxTest : maxProd,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message,
      errorCode: 'RATE_LIMITED',
    },
  });

export const authRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  maxProd: 30,
  maxTest: 1000,
  message: 'Too many authentication attempts. Please try again later.',
});

export const apiRateLimiter = createLimiter({
  windowMs: 1 * 60 * 1000,
  maxProd: 200,
  maxTest: 2000,
  message: 'Rate limit exceeded. Please slow down.',
});
