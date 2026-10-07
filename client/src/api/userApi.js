import client from './client.js';
import { updateProfileMock, updatePasswordMock } from '../mocks/auth.js';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// PUT /api/users/me → updated user
export async function updateProfile(patch) {
  if (USE_MOCK) return updateProfileMock(patch);
  const { data } = await client.put('/users/me', patch);
  return data;
}

// PUT /api/users/me/password → { ok }
export async function updatePassword(payload) {
  if (USE_MOCK) return updatePasswordMock(payload);
  const { data } = await client.put('/users/me/password', payload);
  return data;
}

// DELETE /api/users/me { password } → 204. Deletes the account and all its logs.
export async function deleteAccount(password) {
  if (USE_MOCK) throw new Error('Not available in the offline demo.');
  await client.delete('/users/me', { data: { password } });
}
