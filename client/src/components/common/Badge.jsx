import { PRIORITY_STYLES, ROLE_STYLES, STATUS_STYLES } from '../../utils/constants';
import { formatLabel } from '../../utils/formatters';

export const PriorityBadge = ({ priority }) => {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {formatLabel(priority)}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || STATUS_STYLES.open;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {formatLabel(status)}
    </span>
  );
};

export const RoleBadge = ({ role }) => {
  const style = ROLE_STYLES[role] || ROLE_STYLES.viewer;
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${style}`}>
      {role}
    </span>
  );
};
