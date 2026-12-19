const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'employees-test-'));
process.env.DATA_DIR = dataDir;
const { server } = require('../../server');

let baseUrl;

before(async () => {
  await new Promise(resolve => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/employees`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});

const newEmployee = (overrides = {}) => ({
  firstName: 'Test',
  lastName: 'User',
  email: `test.${Date.now()}.${Math.random().toString(36).slice(2)}@example.com`,
  role: 'Engineer',
  department: 'Engineering',
  status: 'Active',
  startDate: '2024-01-15',
  ...overrides
});

const send = (method, url, body) =>
  fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

test('GET returns the seeded employees', async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 200);
  const employees = await response.json();
  assert.ok(Array.isArray(employees));
  assert.ok(employees.length >= 8);
});

test('POST creates, PUT updates and DELETE removes an employee', async () => {
  const created = await send('POST', baseUrl, newEmployee());
  assert.equal(created.status, 201);
  const employee = await created.json();
  assert.match(employee.id, /^p-/);

  const updated = await send('PUT', `${baseUrl}/${employee.id}`, { ...employee, role: 'Senior Engineer' });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).role, 'Senior Engineer');

  const removed = await send('DELETE', `${baseUrl}/${employee.id}`);
  assert.equal(removed.status, 204);

  const list = await (await fetch(baseUrl)).json();
  assert.ok(!list.some(item => item.id === employee.id));
});

test('POST rejects invalid input with 400', async () => {
  const response = await send('POST', baseUrl, newEmployee({ email: 'not-an-email' }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'Enter a valid email address.');
});

test('POST rejects a duplicate email with 409', async () => {
  const employee = newEmployee();
  assert.equal((await send('POST', baseUrl, employee)).status, 201);
  assert.equal((await send('POST', baseUrl, { ...employee, email: employee.email.toUpperCase() })).status, 409);
});

test('PUT and DELETE return 404 for an unknown id', async () => {
  assert.equal((await send('PUT', `${baseUrl}/p-missing`, newEmployee())).status, 404);
  assert.equal((await send('DELETE', `${baseUrl}/p-missing`)).status, 404);
});

test('unknown API route returns 404', async () => {
  const response = await fetch(`${baseUrl.replace('/employees', '')}/unknown`);
  assert.equal(response.status, 404);
});
