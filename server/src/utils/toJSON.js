// Shared schema option: `_id` → `id`, drop `__v`, `userId`, timestamps. Matches the client's
// mock records, which are plain objects with an `id` string.
export const toJSON = {
  virtuals: true,
  versionKey: false,
  transform(doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.userId;
    delete ret.createdAt;
    delete ret.updatedAt;
    return ret;
  },
};

// Subdocuments: strip their auto `_id` and `id` so nested arrays match the client shape.
export const subdoc = { _id: false, id: false };
