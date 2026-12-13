import { z } from 'zod';

export const listHistoryQuerySchema = z.object({
  operationType: z
    .enum(['', 'all', 'remove_bg', 'resize', 'compress', 'filter', 'convert'])
    .optional()
    .default(''),
  status: z
    .enum(['', 'all', 'pending', 'processing', 'completed', 'failed'])
    .optional()
    .default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});
