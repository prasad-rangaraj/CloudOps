import mongoose from 'mongoose';
import * as notificationService from '../services/notificationService.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.getUserNotifications(req.user._id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notifications retrieved',
    data: result,
  });
});

export const markAsRead = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid notification ID', 'INVALID_OBJECT_ID');
  }
  const notification = await notificationService.markNotificationAsRead(
    req.params.id,
    req.user._id
  );
  if (!notification) {
    throw new ApiError(404, 'Notification not found', 'NOT_FOUND');
  }
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notification marked as read',
    data: { notification },
  });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await notificationService.markAllNotificationsAsRead(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'All notifications marked as read',
  });
});
