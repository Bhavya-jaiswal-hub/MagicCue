import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const projectIdParamSchema = z.object({
  projectId: z.string().regex(objectIdRegex, 'Invalid project ID'),
});

export const versionParamsSchema = z.object({
  projectId: z.string().regex(objectIdRegex, 'Invalid project ID'),
  versionId: z.string().regex(objectIdRegex, 'Invalid version ID'),
});

export const listProjectsQuerySchema = z.object({
  search: z.string().trim().max(100).optional().default(''),
  sort: z.enum(['newest', 'oldest', 'name', 'updatedAt', 'recent']).optional().default('newest'),
  operationType: z
    .enum(['all', 'remove_bg', 'resize', 'compress', 'filter', 'convert', 'bg', 'filters'])
    .optional()
    .default('all'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});

export const updateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Project name cannot be empty')
      .max(100, 'Project name must be 100 characters or fewer')
      .optional(),
    activeVersionId: z.string().regex(objectIdRegex, 'Invalid version ID').optional(),
  })
  .refine((data) => data.name !== undefined || data.activeVersionId !== undefined, {
    message: 'At least one field (name or activeVersionId) must be provided',
  });
