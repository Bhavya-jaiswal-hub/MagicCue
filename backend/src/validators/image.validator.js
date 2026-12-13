import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const imageProjectParamSchema = z.object({
  projectId: z.string().regex(objectIdRegex, 'Invalid project ID'),
});

export const downloadParamsSchema = z.object({
  projectId: z.string().regex(objectIdRegex, 'Invalid project ID'),
  versionId: z.string().regex(objectIdRegex, 'Invalid version ID'),
});

export const removeBgSchema = z.object({
  sourceVersionId: z.string().regex(objectIdRegex, 'Invalid source version ID').optional(),
});

export const resizeSchema = z.object({
  sourceVersionId: z.string().regex(objectIdRegex, 'Invalid source version ID').optional(),
  width: z.coerce.number().int().min(16, 'Width must be at least 16px').max(8000),
  height: z.coerce.number().int().min(16, 'Height must be at least 16px').max(8000),
  maintainAspectRatio: z.boolean().default(true),
  fitMode: z.enum(['scale', 'fit', 'fill', 'crop']).default('fit'),
});

export const compressSchema = z.object({
  sourceVersionId: z.string().regex(objectIdRegex, 'Invalid source version ID').optional(),
  mode: z.enum(['auto', 'custom']).default('custom'),
  quality: z.coerce
    .number()
    .int()
    .min(10, 'Quality must be between 10 and 100')
    .max(100)
    .default(82),
});

export const filterSchema = z.object({
  sourceVersionId: z.string().regex(objectIdRegex, 'Invalid source version ID').optional(),
  preset: z
    .enum([
      'none',
      'crisp',
      'mono',
      'grayscale',
      'sepia',
      'vivid',
      'warm',
      'cool',
      'vintage',
      'blur',
      'sharpen',
    ])
    .default('none'),
  adjustments: z
    .object({
      brightness: z.coerce.number().min(50).max(150).default(100),
      contrast: z.coerce.number().min(50).max(150).default(100),
      saturation: z.coerce.number().min(0).max(200).default(100),
      blur: z.coerce.number().min(0).max(10).default(0),
    })
    .default({
      brightness: 100,
      contrast: 100,
      saturation: 100,
      blur: 0,
    }),
});

export const convertSchema = z.object({
  sourceVersionId: z.string().regex(objectIdRegex, 'Invalid source version ID').optional(),
  targetFormat: z.enum(['png', 'jpg', 'webp', 'avif']),
});
