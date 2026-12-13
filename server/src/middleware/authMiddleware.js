import mongoose from 'mongoose';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAuthToken } from '../utils/tokenUtils.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required', 'UNAUTHENTICATED');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token missing', 'UNAUTHENTICATED');
  }

  let decoded;
  try {
    decoded = verifyAuthToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired authentication token', 'INVALID_TOKEN');
  }

  if (typeof decoded?.sub !== 'string' || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
    throw new ApiError(401, 'Invalid authentication token payload', 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account not found or inactive', 'UNAUTHENTICATED');
  }

  req.user = user;
  next();
});
