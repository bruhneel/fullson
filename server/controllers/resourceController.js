import { store } from '../storage/store.js';

export function createResourceHandlers(collection) {
  return {
    getAll: (req, res) => {
      const items = store.getItems(collection, req.user.id);
      res.json(items);
    },
    getOne: (req, res) => {
      const item = store.getItem(collection, req.params.id, req.user.id);
      if (!item) return res.status(404).json({ message: 'Item not found' });
      res.json(item);
    },
    create: (req, res) => {
      const item = store.createItem(collection, req.body, req.user.id);
      res.status(201).json(item);
    },
    update: (req, res) => {
      const item = store.updateItem(collection, req.params.id, req.body, req.user.id);
      if (!item) return res.status(404).json({ message: 'Item not found' });
      res.json(item);
    },
    remove: (req, res) => {
      const ok = store.deleteItem(collection, req.params.id, req.user.id);
      if (!ok) return res.status(404).json({ message: 'Item not found' });
      res.json({ id: req.params.id });
    },
  };
}
