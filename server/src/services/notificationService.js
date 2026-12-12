import Notification from '../models/Notification.js';
import { emitToUser } from '../sockets/socketServer.js';

export const createNotification = async ({
  workspaceId,
  recipientId,
  actorId,
  type,
  message,
  resourceId = null,
  resourceType = 'incident',
}) => {
  if (!recipientId) return null;
  if (actorId && recipientId.toString() === actorId.toString()) {
    return null;
  }

  const notification = await Notification.create({
    workspaceId,
    recipientId,
    actorId,
    type,
    message,
    resourceId,
    resourceType,
  });

  const populated = await Notification.findById(notification._id)
    .populate('actorId', 'name email avatar')
    .populate('workspaceId', 'name slug');

  emitToUser(recipientId, 'notification:new', { notification: populated });
  return populated;
};

export const getUserNotifications = async (userId, { workspaceId, unreadOnly, limit = 30 } = {}) => {
  const filter = { recipientId: userId };
  if (workspaceId) filter.workspaceId = workspaceId;
  if (unreadOnly === 'true') filter.isRead = false;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 30, 100))
      .populate('actorId', 'name email avatar')
      .populate('workspaceId', 'name slug'),
    Notification.countDocuments({ recipientId: userId, isRead: false }),
  ]);

  return { notifications, unreadCount };
};

export const markNotificationAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: userId },
    { isRead: true },
    { new: true }
  );
  return notification;
};

export const markAllNotificationsAsRead = async (userId) => {
  await Notification.updateMany({ recipientId: userId, isRead: false }, { isRead: true });
};
