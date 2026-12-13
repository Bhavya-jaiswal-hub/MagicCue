import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const listAdminUsersQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(''),
  status: z.enum(['', 'all', 'active', 'suspended']).optional().default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const updateAdminUserStatusParamsSchema = z.object({
  userId: z.string().regex(objectIdRegex, 'Invalid user ID'),
});

export const updateAdminUserStatusBodySchema = z.object({
  status: z.enum(['active', 'suspended']),
});

export const listFailedOperationsQuerySchema = z.object({
  provider: z.enum(['', 'all', 'clearbackdrop', 'cloudinary']).optional().default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const listAdminPaymentsQuerySchema = z.object({
  status: z.enum(['', 'all', 'pending', 'captured', 'failed']).optional().default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
