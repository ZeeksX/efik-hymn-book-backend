import { z } from 'zod';

export const createCorrectionSchema = z.object({
  body: z.object({
    hymnNumber: z.coerce.number().int().positive().optional(),
    hymnTitle: z.string().trim().optional(),
    type: z.enum(['lyrics', 'title', 'chorus', 'other']).default('lyrics'),
    currentText: z.string().trim().optional(),
    suggestedText: z.string().trim().optional(),
    message: z.string().trim().min(1, 'Correction details are required.'),
    submittedBy: z.string().trim().optional(),
  }),
});

export const updateCorrectionStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    status: z.enum(['pending', 'reviewing', 'accepted', 'rejected']),
  }),
});
