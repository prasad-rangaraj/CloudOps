import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import Activity from '../models/Activity.js';
import Comment from '../models/Comment.js';
import Incident from '../models/Incident.js';
import Membership from '../models/Membership.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';

export const seedDatabase = async () => {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) {
    return;
  }

  const [sanjay, arun, prasad, meera] = await User.create([
    {
      name: 'Sanjay Nair',
      email: 'sanjay@cloudops.dev',
      password: 'Password123!',
      jobTitle: 'VP of Engineering',
    },
    {
      name: 'Arun Kumar',
      email: 'arun@cloudops.dev',
      password: 'Password123!',
      jobTitle: 'Senior SRE',
    },
    {
      name: 'Prasad Rangaraj',
      email: 'prasad@cloudops.dev',
      password: 'Password123!',
      jobTitle: 'Backend Developer',
    },
    {
      name: 'Meera Iyer',
      email: 'meera@cloudops.dev',
      password: 'Password123!',
      jobTitle: 'QA Analyst',
    },
  ]);

  const workspace = await Workspace.create({
    name: 'Engineering Team',
    slug: 'engineering-team',
    description: 'Core production cloud infrastructure & API reliability workspace',
    ownerId: sanjay._id,
    incidentSeq: 6,
  });

  await Membership.create([
    { workspaceId: workspace._id, userId: sanjay._id, role: 'owner' },
    { workspaceId: workspace._id, userId: arun._id, role: 'admin' },
    { workspaceId: workspace._id, userId: prasad._id, role: 'engineer' },
    { workspaceId: workspace._id, userId: meera._id, role: 'viewer' },
  ]);

  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

  const incidents = await Incident.create([
    {
      incidentNumber: 'INC-0001',
      workspaceId: workspace._id,
      title: 'Payment gateway returning HTTP 502 on checkout',
      description: 'Upstream TLS handshake timeouts observed across ap-south-1 edge nodes.',
      category: 'backend',
      environment: 'production',
      priority: 'critical',
      status: 'in_progress',
      reporterId: meera._id,
      assigneeId: arun._id,
      createdAt: hoursAgo(36),
      updatedAt: hoursAgo(2),
    },
    {
      incidentNumber: 'INC-0002',
      workspaceId: workspace._id,
      title: 'Redis cluster memory eviction spike',
      description: 'Session store cache eviction rate crossed 15% following traffic surge.',
      category: 'infrastructure',
      environment: 'production',
      priority: 'high',
      status: 'open',
      reporterId: prasad._id,
      assigneeId: arun._id,
      createdAt: hoursAgo(28),
      updatedAt: hoursAgo(4),
    },
    {
      incidentNumber: 'INC-0003',
      workspaceId: workspace._id,
      title: 'MongoDB slow query latency on analytics endpoint',
      description: 'Missing compound index causing 2.4s p95 latency on workspace dashboard.',
      category: 'database',
      environment: 'production',
      priority: 'high',
      status: 'resolved',
      reporterId: sanjay._id,
      assigneeId: prasad._id,
      resolution: 'Added compound index on { workspaceId: 1, status: 1, priority: 1, createdAt: -1 }.',
      resolvedAt: hoursAgo(12),
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(12),
    },
    {
      incidentNumber: 'INC-0004',
      workspaceId: workspace._id,
      title: 'OAuth callback redirect mismatch in staging',
      description: 'Staging preview URLs fail state verification after deploy #418.',
      category: 'security',
      environment: 'staging',
      priority: 'medium',
      status: 'open',
      reporterId: meera._id,
      assigneeId: null,
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(18),
    },
    {
      incidentNumber: 'INC-0005',
      workspaceId: workspace._id,
      title: 'Dashboard chart tooltip clipping on mobile viewport',
      description: 'Recharts tooltip overflows horizontally on 375px screens.',
      category: 'frontend',
      environment: 'staging',
      priority: 'low',
      status: 'resolved',
      reporterId: meera._id,
      assigneeId: prasad._id,
      resolution: 'Added responsive container wrapper and constrained tooltip max-width.',
      resolvedAt: hoursAgo(6),
      createdAt: hoursAgo(48),
      updatedAt: hoursAgo(6),
    },
    {
      incidentNumber: 'INC-0006',
      workspaceId: workspace._id,
      title: 'Kubernetes ingress TLS certificate renewal alert',
      description: 'Cert-manager webhook timed out on staging-02 namespace.',
      category: 'deployment',
      environment: 'production',
      priority: 'critical',
      status: 'open',
      reporterId: arun._id,
      assigneeId: prasad._id,
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(5),
    },
  ]);

  await Comment.create([
    {
      incidentId: incidents[0]._id,
      workspaceId: workspace._id,
      authorId: arun._id,
      content: 'Isolated timeout to edge proxy pool B. Draining unhealthy pods and rotating upstream connections.',
    },
    {
      incidentId: incidents[0]._id,
      workspaceId: workspace._id,
      authorId: prasad._id,
      content: 'Confirmed connection pool saturation logs in checkout-service. Preparing hotfix PR.',
    },
  ]);

  await Activity.create([
    {
      workspaceId: workspace._id,
      actorId: sanjay._id,
      action: 'workspace.created',
      description: 'Created workspace "Engineering Team"',
    },
    {
      workspaceId: workspace._id,
      incidentId: incidents[0]._id,
      actorId: meera._id,
      action: 'incident.created',
      description: 'Created INC-0001: Payment gateway returning HTTP 502 on checkout',
    },
    {
      workspaceId: workspace._id,
      incidentId: incidents[0]._id,
      actorId: sanjay._id,
      action: 'incident.assigned',
      description: 'Assigned INC-0001 to Arun Kumar',
    },
    {
      workspaceId: workspace._id,
      incidentId: incidents[2]._id,
      actorId: prasad._id,
      action: 'incident.status_changed',
      description: 'Updated INC-0003 status from in_progress to resolved',
    },
  ]);

  await Notification.create([
    {
      workspaceId: workspace._id,
      recipientId: arun._id,
      actorId: sanjay._id,
      type: 'incident_assigned',
      message: 'Sanjay Nair assigned INC-0001 to you',
      resourceId: incidents[0]._id,
      resourceType: 'incident',
    },
    {
      workspaceId: workspace._id,
      recipientId: prasad._id,
      actorId: arun._id,
      type: 'incident_assigned',
      message: 'Arun Kumar assigned INC-0006 to you',
      resourceId: incidents[5]._id,
      resourceType: 'incident',
    },
  ]);

  console.log('[Seed] Sample CloudOps workspace & demo users created (password: Password123!)');
};

export const seedIfEmpty = async () => {
  try {
    await seedDatabase();
  } catch (err) {
    console.error('[Seed] Error seeding database:', err);
  }
};

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  connectDatabase()
    .then(seedDatabase)
    .then(async () => {
      await disconnectDatabase();
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
