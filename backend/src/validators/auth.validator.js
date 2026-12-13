import { z } from 'zod';

export const googleAuthSchema = z.object({
  idToken: z
    .string({ required_error: 'Google ID token is required' })
    .trim()
    .min(10, 'Invalid Google ID token'),
});
