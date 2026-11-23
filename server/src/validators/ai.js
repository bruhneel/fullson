import { z } from 'zod';
import { pendingSchema } from '../services/coachRequest.js';
import { summaryQuery } from './analytics.js';

const historyItem = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().max(4000),
}).strip();

export const chatSchema = z.object({
  message: z.string().trim().min(1, 'Message is required').max(2000, 'Keep messages under 2000 characters'),
  history: z.array(historyItem).max(50).default([]),
  pending: pendingSchema.optional(),
  // Filters from the Analytics page's "Ask AI about this" button (optional).
  analytics: summaryQuery.optional(),
}).strip();
