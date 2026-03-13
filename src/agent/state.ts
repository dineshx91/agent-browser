import { z } from 'zod';

export const SerpItem = z.object({
  rank: z.number(),
  title: z.string(),
  url: z.string().url(),
  snippet: z.string().optional(),
});

export const Extraction = z.object({
  url: z.string().url(),
  text: z.string(),
  wordCount: z.number(),
  error: z.string().optional(),
});

export const Quality = z.object({
  score: z.number().min(0).max(1),
  reason: z.string(),
});

export const AgentStateSchema = z.object({
  userQuery: z.string(),
  lang: z.string().default('en'),
  k: z.number().int().min(1).max(20).default(10),
  attempt: z.number().int().min(0).default(0),
  maxAttempts: z.number().int().min(1).max(5).default(3),
  searchTerms: z.array(z.string()).default([]),
  serp: z.array(SerpItem).default([]),
  selectedUrls: z.array(z.string().url()).default([]),
  extractions: z.record(z.string(), Extraction).default({}),
  quality: Quality.optional(),
  synthesis: z.string().optional(),
});

export type AgentState = z.infer<typeof AgentStateSchema>;
