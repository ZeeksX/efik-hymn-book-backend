import { z } from 'zod';

const efikVerseBlockSchema = z.object({
  type: z.literal('verse').optional(),
  number: z.number().int().positive(),
  lines: z.array(z.string()).min(1),
  part: z.string().optional(),
});

const efikChorusBlockSchema = z.object({
  type: z.literal('chorus'),
  lines: z.array(z.string()).min(1),
  part: z.string().optional(),
});

export const hymnUpsertSchema = z.object({
  body: z.object({
    number: z.number().int().positive(),
    title: z.string().min(1),
    alternateTitle: z.string().optional(),
    hasChorus: z.boolean().optional(),
    parts: z.array(z.string()).nullable().optional(),
    verses: z.array(z.union([efikChorusBlockSchema, efikVerseBlockSchema])).min(1),
    chorus: z
      .object({
        label: z.string().optional(),
        lines: z.array(z.string().min(1)).min(1),
      })
      .optional(),
    tags: z.array(z.string()).optional(),
    status: z.enum(['draft', 'published', 'archived']).default('published'),
  }),
});

export const hymnUpdateByNumberSchema = z.object({
  params: z.object({
    number: z.coerce.number().int().positive(),
  }),
  body: hymnUpsertSchema.shape.body,
});

export const hymnQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    category: z.string().optional(),
    letter: z.string().optional(),
    sort: z.enum(['number', 'title', 'createdAt', 'updatedAt']).default('number'),
    order: z.enum(['asc', 'desc']).default('asc'),
  }),
});

export const hymnNumberParamSchema = z.object({
  params: z.object({
    number: z.coerce.number().int().positive(),
  }),
});
