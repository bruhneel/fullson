import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mentionedUsers } from '../src/services/adminService.js';

const users = [
  { name: 'Aarav Sharma', email: 'demo.male@vitalsync.app' },
  { name: 'Diya Nair', email: 'demo.female@vitalsync.app' },
  { name: 'Al Ng', email: 'al@x.io' },
];

test('mentionedUsers matches full name, first name, email; ignores short first names and substrings', () => {
  assert.deepEqual(mentionedUsers(users, 'How is aarav doing?').map((u) => u.name), ['Aarav Sharma']);
  assert.deepEqual(mentionedUsers(users, 'compare Diya Nair and demo.male@vitalsync.app').map((u) => u.name), ['Aarav Sharma', 'Diya Nair']);
  assert.deepEqual(mentionedUsers(users, 'who is most active overall?'), []); // "al" in "overall" must not match
  assert.deepEqual(mentionedUsers(users, 'diyas stats'), []);
});
