import { getStore, nextId } from './seed.js';
import { USER_KEY } from '../api/client.js';

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

function requireStore(collection) {
  const user = currentUser();
  if (!user) throw new Error('Not signed in.');
  return getStore(user)[collection];
}

const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

// In-session mock CRUD over one collection of the shared seed store. Mutations persist for
// the session so add/edit/delete visibly work.
export function makeMockCrud(collection) {
  const prefix = collection[0];
  return {
    async list() {
      await delay();
      return [...requireStore(collection)].sort(byDateDesc);
    },
    async create(payload) {
      await delay();
      const item = { id: nextId(prefix), ...payload };
      requireStore(collection).unshift(item);
      return item;
    },
    async update(id, payload) {
      await delay();
      const arr = requireStore(collection);
      const i = arr.findIndex((x) => x.id === id);
      if (i === -1) throw new Error('Record not found.');
      arr[i] = { ...arr[i], ...payload, id };
      return arr[i];
    },
    async remove(id) {
      await delay();
      const arr = requireStore(collection);
      const i = arr.findIndex((x) => x.id === id);
      if (i !== -1) arr.splice(i, 1);
      return { id };
    },
  };
}
