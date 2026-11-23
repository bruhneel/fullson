import client from './client.js';
import { chatMock, getHistoryMock } from '../mocks/ai.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// POST /api/ai/chat → { reply, insights?, program?, chips? }
// `analytics` = optional filters from the Analytics page's "Ask AI about this" button.
export function chat({ message, history, analytics, pending }) {
  if (USE_MOCK) return chatMock({ message, history });
  return client.post('/ai/chat', { message, history, pending, ...(analytics && { analytics }) }).then((r) => r.data);
}

// Mock: persistent per-user history + insights. Real: GET /api/ai/insights → { history: [], insights }
// (the server computes insights from the DB; chat history stays in the page).
export function getHistory() {
  if (USE_MOCK) return getHistoryMock();
  return client.get('/ai/insights').then((r) => r.data);
}

export const aiApi = { chat, getHistory };
