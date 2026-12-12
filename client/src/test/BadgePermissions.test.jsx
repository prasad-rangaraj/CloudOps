import { render, screen } from '@testing-library/react';
import { PriorityBadge, RoleBadge, StatusBadge } from '../components/common/Badge';
import {
  canAssignIncidents,
  canDeleteIncidents,
  canDeleteWorkspace,
  canUpdateIncidentStatus,
} from '../utils/permissions';

describe('Badges & Role Permissions', () => {
  it('renders status, priority, and role badges cleanly', () => {
    render(
      <div>
        <PriorityBadge priority="critical" />
        <StatusBadge status="in_progress" />
        <RoleBadge role="engineer" />
      </div>
    );

    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText('engineer')).toBeInTheDocument();
  });

  it('enforces frontend permission helper rules accurately', () => {
    const incident = { assigneeId: { _id: 'eng-1' }, reporterId: { _id: 'viewer-1' } };

    expect(canDeleteWorkspace('owner')).toBe(true);
    expect(canDeleteWorkspace('admin')).toBe(false);
    expect(canAssignIncidents('admin')).toBe(true);
    expect(canAssignIncidents('engineer')).toBe(false);
    expect(canDeleteIncidents('viewer')).toBe(false);
    expect(canUpdateIncidentStatus('engineer', incident, 'eng-1')).toBe(true);
    expect(canUpdateIncidentStatus('engineer', incident, 'other-eng')).toBe(false);
    expect(canUpdateIncidentStatus('viewer', incident, 'viewer-1')).toBe(false);
  });
});
