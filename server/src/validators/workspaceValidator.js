import { z } from 'zod';
import { INCIDENT_ENVIRONMENTS, INCIDENT_PRIORITIES } from '../models/Incident.js';
import { WORKSPACE_ROLES } from '../models/Membership.js';

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(80),
  description: z.string().trim().max(500).optional(),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  logo: z.string().trim().max(500).nullable().optional(),
  settings: z
    .object({
      allowEngineersViewAll: z.boolean().optional(),
      allowViewersViewAll: z.boolean().optional(),
      allowViewersComment: z.boolean().optional(),
      defaultPriority: z.enum(INCIDENT_PRIORITIES).optional(),
      defaultEnvironment: z.enum(INCIDENT_ENVIRONMENTS).optional(),
    })
    .optional(),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(WORKSPACE_ROLES.filter((role) => role !== 'owner'), {
    errorMap: () => ({ message: 'Role must be admin, engineer, or viewer' }),
  }),
});
