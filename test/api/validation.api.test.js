const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'employees-edge-test-'));
process.env.DATA_DIR = dataDir;
const { server } = require('../../server');

const requiredFields = ['firstName', 'lastName', 'email', 'role', 'department', 'status', 'startDate'];
let baseUrl;
let rootUrl;

before(async () => {
  await new Promise(resolve => server.listen(0, resolve));
  rootUrl = `http://127.0.0.1:${server.address().port}`;
  baseUrl = `${rootUrl}/api/employees`;
});

after(async () => {
  await new Promise(resolve => server.close(resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
});

const newEmployee = (overrides = {}) => ({
  firstName: 'Edge',
  lastName: 'Case',
  email: `edge.${Date.now()}.${Math.random().toString(36).slice(2)}@example.com`,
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

const createEmployee = async (overrides = {}) => {
  const response = await send('POST', baseUrl, newEmployee(overrides));
  assert.equal(response.status, 201);
  return response.json();
};

test('POST rejects a blank required field with 400', async () => {
  for (const field of requiredFields) {
    const response = await send('POST', baseUrl, newEmployee({ [field]: '   ' }));
    assert.equal(response.status, 400, field);
    assert.equal((await response.json()).error, `${field} is required.`);
  }
});

test('POST rejects a missing required field with 400', async () => {
  for (const field of requiredFields) {
    const body = newEmployee();
    delete body[field];
    const response = await send('POST', baseUrl, body);
    assert.equal(response.status, 400, field);
    assert.equal((await response.json()).error, `${field} is required.`);
  }
});

test('POST rejects an unknown status with 400', async () => {
  const response = await send('POST', baseUrl, newEmployee({ status: 'Retired' }));
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'Choose a valid employee status.');
});

test('POST accepts every allowed status', async () => {
  for (const status of ['Active', 'On leave', 'Inactive']) {
    const response = await send('POST', baseUrl, newEmployee({ status }));
    assert.equal(response.status, 201, status);
    assert.equal((await response.json()).status, status);
  }
});

test('POST rejects a start date with the wrong format or an impossible month', async () => {
  for (const startDate of ['15/01/2024', '2024-13-01', '2024-1-5']) {
    const response = await send('POST', baseUrl, newEmployee({ startDate }));
    assert.equal(response.status, 400, startDate);
    assert.equal((await response.json()).error, 'Enter a valid start date.');
  }
});

test('POST enforces maximum field lengths', async () => {
  const cases = [
    { overrides: { firstName: 'a'.repeat(61) }, error: 'firstName must be 60 characters or fewer.' },
    { overrides: { lastName: 'a'.repeat(61) }, error: 'lastName must be 60 characters or fewer.' },
    { overrides: { role: 'a'.repeat(81) }, error: 'role must be 80 characters or fewer.' },
    { overrides: { department: 'a'.repeat(61) }, error: 'department must be 60 characters or fewer.' },
    { overrides: { email: `${'a'.repeat(115)}@example.com` }, error: 'email must be 120 characters or fewer.' }
  ];
  for (const { overrides, error } of cases) {
    const response = await send('POST', baseUrl, newEmployee(overrides));
    assert.equal(response.status, 400, error);
    assert.equal((await response.json()).error, error);
  }
});

test('POST accepts field values at the maximum length', async () => {
  const response = await send('POST', baseUrl, newEmployee({ firstName: 'a'.repeat(60) }));
  assert.equal(response.status, 201);
});

test('POST trims surrounding whitespace from fields', async () => {
  const employee = await createEmployee({ firstName: '  Ada  ', role: ' Analyst ' });
  assert.equal(employee.firstName, 'Ada');
  assert.equal(employee.role, 'Analyst');
});

test('POST rejects a body that is not an object with 400', async () => {
  for (const body of [[], null, 'text']) {
    const response = await send('POST', baseUrl, body);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, 'Employee details are required.');
  }
});

test('POST rejects malformed JSON with 400', async () => {
  const response = await fetch(baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"firstName":'
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'Request body must be valid JSON.');
});

test('PUT rejects invalid input with 400 and leaves the record unchanged', async () => {
  const employee = await createEmployee();
  const response = await send('PUT', `${baseUrl}/${employee.id}`, { ...employee, status: 'Retired' });
  assert.equal(response.status, 400);

  const list = await (await fetch(baseUrl)).json();
  assert.equal(list.find(item => item.id === employee.id).status, employee.status);
});

test('PUT allows an employee to keep their own email', async () => {
  const employee = await createEmployee();
  const response = await send('PUT', `${baseUrl}/${employee.id}`, { ...employee, role: 'Lead' });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).email, employee.email);
});

test('PUT rejects an email already used by another employee with 409', async () => {
  const first = await createEmployee();
  const second = await createEmployee();
  const response = await send('PUT', `${baseUrl}/${second.id}`, { ...second, email: first.email });
  assert.equal(response.status, 409);
});

test('PUT keeps the original id even if the body supplies a different one', async () => {
  const employee = await createEmployee();
  const response = await send('PUT', `${baseUrl}/${employee.id}`, { ...employee, id: 'p-hijack', role: 'Lead' });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).id, employee.id);
});

test('employee routes reject IDs that are not valid URL encoding with 400', async () => {
  const put = await send('PUT', `${baseUrl}/%E0%A4%A`, newEmployee());
  assert.equal(put.status, 400);
  assert.equal((await put.json()).error, 'Invalid employee ID.');

  const remove = await send('DELETE', `${baseUrl}/%E0%A4%A`);
  assert.equal(remove.status, 400);
});

test('unsupported method on the collection returns 404 for the API', async () => {
  const response = await send('PATCH', baseUrl, {});
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error, 'API route not found.');
});

test('created and deleted employees are reflected in the data file', async () => {
  const employee = await createEmployee();
  const dataFile = path.join(dataDir, 'employees.json');

  const saved = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  assert.ok(saved.some(item => item.id === employee.id));

  await send('DELETE', `${baseUrl}/${employee.id}`);
  const afterDelete = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  assert.ok(!afterDelete.some(item => item.id === employee.id));
});

test('GET / serves the index page as HTML', async () => {
  const response = await fetch(`${rootUrl}/`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/html/);
  assert.match(await response.text(), /<html/i);
});

test('GET for a missing static file returns 404', async () => {
  const response = await fetch(`${rootUrl}/does-not-exist.txt`);
  assert.equal(response.status, 404);
});

test('static paths that escape the public folder are forbidden', async () => {
  const response = await fetch(`${rootUrl}/..%2Fpackage.json`);
  assert.equal(response.status, 403);
});

test('non-GET requests to static files return 405', async () => {
  const response = await send('POST', `${rootUrl}/index.html`, {});
  assert.equal(response.status, 405);
});

test('HEAD returns headers for a static file without a body', async () => {
  const response = await fetch(`${rootUrl}/index.html`, { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.ok(Number(response.headers.get('content-length')) > 0);
  assert.equal(await response.text(), '');
});
