import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.string(),
    category: z.enum(['Case study', 'Engineering', 'Design', 'AI', 'IoT', 'Teardown', 'Field Note']),
    readTime: z.string().optional(),
    featured: z.boolean().optional().default(false),
    draft: z.boolean().optional().default(false),
    keywords: z.array(z.string()).optional(),
  }),
});

export const collections = { blog };
