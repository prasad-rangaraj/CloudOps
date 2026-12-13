import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { notificationService } from '../../services/notificationService';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters';

export const NotificationsPage = () => {
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', 'history', filter],
    queryFn: () =>
      notificationService.listNotifications({
        limit: 100,
        ...(filter === 'unread' ? { unreadOnly: 'true' } : {}),
      }),
  });

  const markReadMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const handleOpen = (notif) => {
    if (!notif.isRead) {
      markReadMutation.mutate(notif._id);
    }
    if (notif.resourceType === 'incident' && notif.resourceId) {
      navigate(`/incidents/${notif.resourceId}`);
    } else if (notif.resourceType === 'invitation') {
      navigate('/onboarding');
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold cloud-text tracking-tight">Notification History</h1>
          <p className="text-xs cloud-text-muted mt-0.5">
            Track assignments, mentions, comments, priority changes, and workspace invitations
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex rounded-full cloud-surface p-1">
            {[
              { key: 'all', label: 'All' },
              { key: 'unread', label: `Unread (${unreadCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                style={
                  filter === tab.key
                    ? { backgroundColor: 'var(--apple-pill-active)', color: 'var(--apple-text)' }
                    : { color: 'var(--apple-text-muted)' }
                }
                className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                  filter === tab.key ? 'shadow-sm' : ''
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending}
              className="cloud-btn-secondary text-xs"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="cloud-card overflow-hidden">
        {isLoading ? (
          <div className="p-5">
            <LoadingSkeleton rows={5} />
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Bell}
              title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              description="Updates on your assigned incidents, mentions, and invitations will appear here."
            />
          </div>
        ) : (
          <div className="divide-y cloud-divide">
            {notifications.map((notif) => (
              <div
                key={notif._id}
                onClick={() => handleOpen(notif)}
                style={!notif.isRead ? { backgroundColor: 'rgba(10, 102, 255, 0.05)' } : undefined}
                className={`flex cursor-pointer items-start justify-between gap-4 px-5 py-4 cloud-row-hover transition ${
                  notif.isRead ? 'opacity-70' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                      notif.isRead ? 'bg-zinc-400' : 'bg-[#EE3170]'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm cloud-text leading-snug">{notif.message}</p>
                    <p className="mt-1 text-xs cloud-text-subtle">
                      {notif.workspaceId?.name ? `${notif.workspaceId.name} · ` : ''}
                      {formatRelativeTime(notif.createdAt)} · {formatDateTime(notif.createdAt)}
                    </p>
                  </div>
                </div>

                {!notif.isRead && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      markReadMutation.mutate(notif._id);
                    }}
                    className="cloud-btn-secondary px-3 py-1 text-xs shrink-0"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
