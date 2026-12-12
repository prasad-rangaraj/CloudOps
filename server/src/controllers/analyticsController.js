import * as analyticsService from '../services/analyticsService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const analytics = await analyticsService.getWorkspaceAnalytics({
    workspace: req.workspace,
    membership: req.membership,
    userId: req.user._id,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Workspace analytics retrieved',
    data: analytics,
  });
});
