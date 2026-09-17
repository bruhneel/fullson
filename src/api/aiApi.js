import client from './client.js';
import { chatMock, getHistoryMock } from '../mocks/ai.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// POST /api/ai/chat → { reply, insights? }
export function chat({ message, history }) {
  if (USE_MOCK) return chatMock({ message, history });
  return client.post('/ai/chat', { message, history }).then((r) => r.data);
}

// Session history + insights (mock-only convenience; real backend derives insights server-side).
export function getHistory() {
  return getHistoryMock();
}

export const aiApi = { chat, getHistory };
