import { z } from 'zod';

const preferencesSchema = z.object({
  defaultCanvasBg: z.enum(['checker-dark', 'checker-light']).optional(),
  defaultExportFormat: z.enum(['png', 'jpg', 'webp']).optional(),
  autoSaveProjects: z.boolean().optional(),
  preserveExif: z.boolean().optional(),
});

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Display name must be at least 2 characters')
      .max(80, 'Display name must be 80 characters or fewer')
      .optional(),
    preferences: preferencesSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.preferences !== undefined, {
    message: 'At least one field (name or preferences) must be provided',
  });
