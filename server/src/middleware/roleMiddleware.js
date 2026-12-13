import { ApiError } from '../utils/ApiError.js';

/**
 * Role-based authorization guard.
 * Requires `requireWorkspaceMember` or `requireIncidentWorkspaceMember`
 * to run earlier in the middleware chain to populate `req.membership`.
 */
export const requireRole = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.membership || typeof req.membership.role !== 'string') {
      return next(new ApiError(403, 'Workspace access denied', 'FORBIDDEN'));
    }
    if (!allowedRoles.includes(req.membership.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action', 'FORBIDDEN'));
    }
    return next();
  };
};
