import { z } from 'zod';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_ENVIRONMENTS,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
} from '../models/Incident.js';

const optionalObjectIdOrEmpty = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val === '' ? null : val));

export const createIncidentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(5000),
  priority: z.enum(INCIDENT_PRIORITIES).optional(),
  category: z.enum(INCIDENT_CATEGORIES, {
    errorMap: () => ({ message: 'Valid incident category is required' }),
  }),
  environment: z.enum(INCIDENT_ENVIRONMENTS).optional(),
  assigneeId: optionalObjectIdOrEmpty,
  dueDate: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val === '' ? null : val)),
});

export const updateIncidentSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(5).max(5000).optional(),
  priority: z.enum(INCIDENT_PRIORITIES).optional(),
  status: z.enum(INCIDENT_STATUSES).optional(),
  category: z.enum(INCIDENT_CATEGORIES).optional(),
  environment: z.enum(INCIDENT_ENVIRONMENTS).optional(),
  assigneeId: optionalObjectIdOrEmpty,
  dueDate: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val === '' ? null : val)),
  resolution: z.string().trim().max(3000).nullable().optional(),
});

export const listIncidentsQuerySchema = z.object({
  status: z.enum([...INCIDENT_STATUSES, 'all']).optional(),
  priority: z.enum([...INCIDENT_PRIORITIES, 'all']).optional(),
  category: z.enum([...INCIDENT_CATEGORIES, 'all']).optional(),
  environment: z.enum([...INCIDENT_ENVIRONMENTS, 'all']).optional(),
  assigneeId: z.string().trim().optional(),
  search: z.string().trim().max(120).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'priority', 'dueDate']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});
