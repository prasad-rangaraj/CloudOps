export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div
    style={{ border: '1px dashed var(--apple-border-strong)', backgroundColor: 'var(--apple-surface)' }}
    className="flex flex-col items-center justify-center rounded-2xl px-6 py-10 text-center"
  >
    {Icon && (
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full cloud-card cloud-text-muted">
        <Icon className="h-5 w-5" />
      </div>
    )}
    <h3 className="text-sm font-semibold cloud-text">{title}</h3>
    {description && <p className="mt-1 max-w-sm text-xs cloud-text-muted">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
