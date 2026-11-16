import { getStore, saveStore, nextId } from './seed.js';
import { userAfterDelay } from './storage.js';

const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

// Every mutation reads the caller's latest store and persists before reporting success.
export function makeMockCrud(collection) {
  const prefix = collection[0];
  return {
    async list() {
      const user = await userAfterDelay();
      return getStore(user)[collection].sort(byDateDesc);
    },
    async get(id) {
      const user = await userAfterDelay();
      const item = getStore(user)[collection].find((x) => x.id === id);
      if (!item) throw new Error('Record not found.');
      return item;
    },
    async create(payload) {
      const user = await userAfterDelay();
      const data = getStore(user);
      const item = { ...payload, id: nextId(prefix) };
      data[collection].unshift(item);
      saveStore(user, data);
      return item;
    },
    async update(id, payload) {
      const user = await userAfterDelay();
      const data = getStore(user);
      const arr = data[collection];
      const i = arr.findIndex((x) => x.id === id);
      if (i === -1) throw new Error('Record not found.');
      arr[i] = { ...arr[i], ...payload, id };
      saveStore(user, data);
      return arr[i];
    },
    async remove(id) {
      const user = await userAfterDelay();
      const data = getStore(user);
      const arr = data[collection];
      const i = arr.findIndex((x) => x.id === id);
      if (i !== -1) arr.splice(i, 1);
      saveStore(user, data);
      return { id };
    },
  };
}
