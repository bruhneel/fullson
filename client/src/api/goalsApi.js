import client from './client.js';
import { goalsMock } from '../mocks/goals.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// /api/goals — list returns goals with computed { current, progress, progressReal, status }.
export const goalsApi = {
  list: () => (USE_MOCK ? goalsMock.list() : client.get('/goals').then((r) => r.data)),
  create: (body) => (USE_MOCK ? goalsMock.create(body) : client.post('/goals', body).then((r) => r.data)),
  update: (id, body) => (USE_MOCK ? goalsMock.update(id, body) : client.put(`/goals/${id}`, body).then((r) => r.data)),
  remove: (id) => (USE_MOCK ? goalsMock.remove(id) : client.delete(`/goals/${id}`).then((r) => r.data)),
};
