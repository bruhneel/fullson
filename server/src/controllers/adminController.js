import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { overview as buildOverview, mentionedUsers } from '../services/adminService.js';
import { buildContext } from '../services/aiContextService.js';
import { adminReply } from '../services/aiService.js';
import { HttpError } from '../utils/httpError.js';

const findUser = async (id) => {
  const user = mongoose.isValidObjectId(id) ? await User.findById(id) : null;
  if (!user) throw new HttpError(404, 'User not found.');
  return user;
};

// GET /api/admin/overview → { today, stats, daily, users, truncated }
export async function overview(req, res) {
  res.json(await buildOverview());
}

// GET /api/admin/users/:id → { user, context } (context = the coach's 30-day aggregates)
export async function userDetail(req, res) {
  const user = await findUser(req.params.id);
  res.json({ user, context: await buildContext(user) });
}

// POST /api/admin/ai { message, history, userId? } → { reply, focus: [{ id, name }] }
export async function ask(req, res) {
  const { message, history, userId } = req.body;
  const recent = history.slice(-10).filter((m) => m.content?.trim());
  const data = await buildOverview();
  const focusRows = userId ? data.users.filter((u) => u.id === userId) : mentionedUsers(data.users, message);
  if (userId && !focusRows.length) throw new HttpError(404, 'User not found.');
  const focusUsers = await Promise.all(focusRows.map(async (row) => ({
    id: row.id,
    name: row.name,
    ...(await buildContext(await findUser(row.id))),
  })));
  const reply = await adminReply({ ...data, focusUsers }, message, recent);
  res.json({ reply, focus: focusRows.map(({ id, name }) => ({ id, name })) });
}
