import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.md' }),
  schema: z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    year: z.number().int(),
    category: z.string().min(1),
    order: z.number().int().positive(),
    artwork: z.enum(['index', 'field', 'type']),
  }),
});

export const collections = { projects };
