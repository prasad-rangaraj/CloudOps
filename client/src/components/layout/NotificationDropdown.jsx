import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { notificationService } from '../../services/notificationService';
import { formatRelativeTime } from '../../utils/formatters';

export const NotificationDropdown = () => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationService.listNotifications({ limit: 20 }),
    refetchInterval: 30000,
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const markReadMutation = useMutation({
    mutationFn: notificationService.markAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: notificationService.markAllAsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleClickItem = (notif) => {
    if (!notif.isRead) {
      markReadMutation.mutate(notif._id);
    }
    setOpen(false);
    if (notif.resourceType === 'incident' && notif.resourceId) {
      navigate(`/incidents/${notif.resourceId}`);
    } else if (notif.resourceType === 'invitation') {
      navigate('/onboarding');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative cloud-icon-btn h-9 w-9"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#EE3170] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl cloud-popover backdrop-blur-xl z-40 overflow-hidden">
          <div className="flex items-center justify-between border-b cloud-border px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold cloud-text">Notifications</h3>
              <p className="text-[11px] cloud-text-muted">{unreadCount} unread</p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                className="inline-flex items-center gap-1 text-xs text-[#0A66FF] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y cloud-divide">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs cloud-text-muted">
                You are all caught up. No notifications yet.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif._id}
                  onClick={() => handleClickItem(notif)}
                  style={!notif.isRead ? { backgroundColor: 'rgba(10, 102, 255, 0.06)' } : undefined}
                  className={`flex cursor-pointer items-start gap-3 px-4 py-3 hover:opacity-85 transition ${
                    notif.isRead ? 'opacity-65' : ''
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                      notif.isRead ? 'bg-zinc-400' : 'bg-[#EE3170]'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs cloud-text leading-relaxed">{notif.message}</p>
                    <p className="mt-1 text-[11px] cloud-text-subtle">
                      {notif.workspaceId?.name ? `${notif.workspaceId.name} · ` : ''}
                      {formatRelativeTime(notif.createdAt)}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markReadMutation.mutate(notif._id);
                      }}
                      className="rounded-full p-1 cloud-text-muted hover:opacity-80"
                      title="Mark as read"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="border-t cloud-border px-4 py-2.5 text-center">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/notifications');
              }}
              className="text-xs font-medium text-[#0A66FF] hover:underline"
            >
              View notification history →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
