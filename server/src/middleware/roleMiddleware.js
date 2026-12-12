import { ApiError } from '../utils/ApiError.js';

export const requireRole = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.membership) {
      return next(new ApiError(403, 'Workspace access denied', 'FORBIDDEN'));
    }
    if (!allowedRoles.includes(req.membership.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action', 'FORBIDDEN'));
    }
    return next();
  };
};
