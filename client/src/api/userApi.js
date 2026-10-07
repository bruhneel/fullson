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

// GET /api/users/me/export → downloads everything the user has logged as a JSON file.
export async function exportData() {
  if (USE_MOCK) throw new Error('Not available in the offline demo.');
  const { data } = await client.get('/users/me/export');
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `vitalsync-export-${data.exportedAt.slice(0, 10)}.json` });
  a.click();
  URL.revokeObjectURL(url);
}
