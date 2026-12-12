import { z } from 'zod';

export const createInvitationSchema = z.object({
  email: z.string().trim().email('Valid email address is required').toLowerCase(),
  role: z.enum(['admin', 'engineer', 'viewer']).default('engineer'),
});

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16, 'Valid invitation token is required'),
});
