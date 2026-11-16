import client from './client.js';
import { makeMockCrud } from '../mocks/crud.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// Builds a CRUD API for one resource, switching between mock and real backend.
// REST: GET/POST /{path}, PUT/DELETE /{path}/{id}. `collection` names the mock store array.
export function makeResourceApi(path, collection) {
  const mock = makeMockCrud(collection);
  return {
    list: (params) =>
      USE_MOCK ? mock.list(params) : client.get(`/${path}`, { params }).then((r) => r.data),
    get: (id) => (USE_MOCK ? mock.get(id) : client.get(`/${path}/${id}`).then((r) => r.data)),
    create: (body) => (USE_MOCK ? mock.create(body) : client.post(`/${path}`, body).then((r) => r.data)),
    update: (id, body) =>
      USE_MOCK ? mock.update(id, body) : client.put(`/${path}/${id}`, body).then((r) => r.data),
    remove: (id) => (USE_MOCK ? mock.remove(id) : client.delete(`/${path}/${id}`).then((r) => r.data)),
  };
}
