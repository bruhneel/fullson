import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerMock, loginMock, updateProfileMock, updatePasswordMock } from '../src/mocks/auth.js';
import { getStore, isoDaysAgo } from '../src/mocks/seed.js';
import { getDashboardMock } from '../src/mocks/dashboard.js';
import { makeMockCrud } from '../src/mocks/crud.js';
import { goalsMock } from '../src/mocks/goals.js';
import { analyticsSummaryMock } from '../src/mocks/analytics.js';
import { chatMock, getHistoryMock } from '../src/mocks/ai.js';
import { USERS_KEY } from '../src/mocks/storage.js';
import { TOKEN_KEY, USER_KEY, writeSession, clearSession, readSession } from '../src/utils/session.js';
import { loadActive, saveActive } from '../src/utils/workout.js';

let values;
beforeEach(() => {
  values = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  } });
  globalThis.window = new EventTarget();
});

const payload = (email = 'first@example.test') => ({
  name: 'New Member', email, password: 'Valid@1234', confirmPassword: 'Valid@1234',
  gender: 'male', age: 25, heightCm: 175, weightKg: 70, goal: 'maintain',
});
const water = makeMockCrud('water');
async function signUp(email) {
  const session = await registerMock(payload(email));
  writeSession(session);
  return session;
}
function assertEmpty(user) {
  for (const rows of Object.values(getStore(user))) assert.deepEqual(rows, []);
  const d = getDashboardMock(user);
  assert.equal(d.nutrition.consumed, 0);
  assert.equal(d.healthStats.water.value, 0);
  assert.equal(d.healthStats.caloriesBurned.value, 0);
  assert.equal(d.week.workouts, 0);
  assert.equal(d.week.avgSleepH, null);
  assert.equal(d.streak, 0);
  assert.deepEqual(d.progress, { percent: 0, completed: 0, total: 0 });
  assert.deepEqual(d.upcoming, []);
  assert.ok(d.nutrition.bars.every((row) => row.value === 0));
  assert.ok(d.activity.every((row) => row.value === 0));
}

test('new accounts have empty fitness data and no invented AI insights', async () => {
  const { user } = await signUp();
  assertEmpty(user);
  const { history, insights } = await getHistoryMock();
  assert.deepEqual(history, []);
  assert.ok(insights.every((i) => i.empty));
  const analytics = await analyticsSummaryMock();
  assert.deepEqual(analytics.table, []);
  assert.ok(Object.values(analytics.kpis).every((n) => n === 0));
  assert.match((await chatMock({ message: 'How is my sleep?' })).reply, /no fitness logs/);
});

test('registration, logout, module reload, login and data persistence are isolated by user ID', async () => {
  const a = await signUp(' First@Example.test ');
  assert.equal(a.user.email, 'first@example.test');
  assert.equal(a.user.password, undefined);
  assert.equal(a.user.auth, undefined);
  const stored = JSON.parse(localStorage.getItem(USERS_KEY)).find((u) => u.id === a.user.id);
  assert.equal(stored.password, undefined);
  assert.ok(stored.auth.hash && stored.auth.salt);
  const item = await water.create({ date: isoDaysAgo(0), amountMl: 250 });
  const goal = await goalsMock.create({ type: 'water', title: 'My water goal', targetValue: 2500, deadline: isoDaysAgo(-7) });
  saveActive({ name: 'Private workout draft' });
  await chatMock({ message: 'How is my week?' });
  const persisted = new Map([...values].filter(([key]) => ![TOKEN_KEY, USER_KEY].includes(key)));
  clearSession();
  assert.deepEqual(new Map(values), persisted); // logout removes session keys only
  assert.equal(loadActive(), null);
  // Fresh module instances simulate loss of all auth/data module memory on refresh.
  const freshAuth = await import(`../src/mocks/auth.js?reload=${Date.now()}`);
  const freshData = await import(`../src/mocks/seed.js?reload=${Date.now()}`);
  const restored = await freshAuth.loginMock({ email: 'FIRST@example.test', password: 'Valid@1234' });
  writeSession(restored);
  assert.equal(restored.user.id, a.user.id);
  assert.equal(freshData.getStore(restored.user).water[0].amountMl, 250);
  assert.equal(getDashboardMock(restored.user).healthStats.water.value, 250);
  assert.equal(loadActive().name, 'Private workout draft');
  assert.equal((await getHistoryMock()).history.length, 2);
  assert.equal((await goalsMock.list())[0].id, goal.id);
  clearSession();
  const b = await signUp('second@example.test');
  assertEmpty(b.user);
  assert.equal(loadActive(), null);
  assert.deepEqual((await getHistoryMock()).history, []);
  await assert.rejects(water.update(item.id, { amountMl: 999 }), /not found/);
  await water.remove(item.id);
  assert.equal(getStore(a.user).water[0].amountMl, 250);
});

test('each fitness collection and goals retain creates, edits and deletions', async () => {
  const { user } = await signUp();
  for (const name of ['workouts', 'meals', 'water', 'sleep', 'weight', 'routines', 'goals']) {
    const api = name === 'goals' ? goalsMock : makeMockCrud(name);
    const row = await api.create({ date: isoDaysAgo(0), name: `My ${name}`, amountMl: 100 });
    await api.update(row.id, { amountMl: 200 });
    assert.equal(getStore(user)[name][0].amountMl, 200);
    await api.remove(row.id);
    assert.deepEqual(getStore(user)[name], []);
  }
});

test('profile/email and password edits survive logout without changing ownership', async () => {
  const { user } = await signUp();
  await updateProfileMock({ name: 'Updated Member', email: ' Updated@Example.test ', id: 'u_male', dailyTargets: { waterMl: 3000, calories: 2000, sleepHours: 8 } });
  await updatePasswordMock({ currentPassword: 'Valid@1234', newPassword: 'Changed@5678' });
  clearSession();
  await assert.rejects(loginMock({ email: 'first@example.test', password: 'Valid@1234' }), /Invalid/);
  await assert.rejects(loginMock({ email: 'updated@example.test', password: 'Valid@1234' }), /Invalid/);
  const next = await loginMock({ email: 'UPDATED@example.test', password: 'Changed@5678' });
  assert.equal(next.user.id, user.id);
  assert.equal(next.user.name, 'Updated Member');
  assert.equal(next.user.dailyTargets.waterMl, 3000);
});

test('duplicate normalized emails and incorrect passwords are rejected', async () => {
  await signUp();
  await assert.rejects(registerMock(payload(' FIRST@example.test ')), { status: 409 });
  await assert.rejects(loginMock({ email: 'first@example.test', password: 'wrong' }), { status: 401 });
  await assert.rejects(updateProfileMock({ email: 'DEMO.MALE@vitalsync.app' }), { status: 409 });
  await assert.rejects(updatePasswordMock({ currentPassword: 'wrong', newPassword: 'Changed@5678' }), { status: 400 });
});

test('both demos retain sample data without seeding other accounts', async () => {
  for (const gender of ['male', 'female']) {
    const demo = await loginMock({ email: `demo.${gender}@vitalsync.app`, password: 'Demo@1234' });
    writeSession(demo);
    const data = getStore(demo.user);
    for (const collection of ['workouts', 'meals', 'water', 'sleep', 'weight', 'goals', 'routines']) assert.ok(data[collection].length > 0);
    const otherGender = gender === 'male' ? 'female' : 'male';
    assert.notEqual(demo.user.id, `u_${otherGender}`);
    clearSession();
  }
  const { user } = await signUp();
  assertEmpty(user);
});

test('"Remember me" off keeps the session out of localStorage', async () => {
  const tab = new Map();
  globalThis.sessionStorage = { getItem: (k) => tab.get(k) ?? null, setItem: (k, v) => tab.set(k, String(v)), removeItem: (k) => tab.delete(k) };
  try {
    const session = await registerMock(payload());
    writeSession(session, false);
    assert.equal(localStorage.getItem(TOKEN_KEY), null);
    assert.equal(readSession().user.id, session.user.id);
    writeSession({ ...session, user: { ...session.user, name: 'Renamed' } }); // profile edit: stays in the tab
    assert.equal(localStorage.getItem(TOKEN_KEY), null);
    assert.equal(readSession().user.name, 'Renamed');
    writeSession(session, true);
    assert.equal(tab.get(TOKEN_KEY), undefined);
    assert.equal(localStorage.getItem(TOKEN_KEY), session.token);
    clearSession();
    assert.equal(readSession().token, null);
  } finally {
    delete globalThis.sessionStorage;
  }
});

test('a pending write is rejected when the session changes', async () => {
  const a = await signUp();
  const b = await registerMock(payload('second@example.test'));
  const pending = water.create({ date: isoDaysAgo(0), amountMl: 900 });
  writeSession(b);
  await assert.rejects(pending, /Session changed/);
  assertEmpty(a.user);
  assertEmpty(b.user);
});

test('storage failures do not report registration or fitness writes as successful', async () => {
  const a = await signUp();
  getStore(a.user);
  localStorage.setItem = () => { throw new Error('Storage full'); };
  await assert.rejects(registerMock(payload('failed@example.test')), /Storage full/);
  await assert.rejects(water.create({ date: isoDaysAgo(0), amountMl: 500 }), /Storage full/);
  assert.equal(JSON.parse(localStorage.getItem(USERS_KEY)).some((u) => u.email === 'failed@example.test'), false);
  assert.deepEqual(getStore(a.user).water, []);
  assert.equal(readSession().user.id, a.user.id);
});
