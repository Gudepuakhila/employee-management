const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'employees-feature-test-'));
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

const hire = overrides => ({
    firstName: 'Riya',
    lastName: 'Shah',
    email: `riya.shah.${Math.random().toString(36).slice(2)}@northstar.co`,
    role: 'QA Analyst',
    department: 'Engineering',
    status: 'Active',
    startDate: '2025-02-03',
    ...overrides
});

const send = (method, url, body) =>
    fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

const listEmployees = async () => (await fetch(baseUrl)).json();

test('onboarding: a new hire appears in the directory with the details entered', async () => {
    const response = await send('POST', baseUrl, hire());
    assert.equal(response.status, 201);
    const hired = await response.json();

    const found = (await listEmployees()).find(item => item.id === hired.id);
    assert.equal(found.firstName, 'Riya');
    assert.equal(found.department, 'Engineering');
    assert.equal(found.startDate, '2025-02-03');
});

test('leave: changing a person to On leave is saved and visible in the directory', async () => {
    const employee = await (await send('POST', baseUrl, hire())).json();

    const response = await send('PUT', `${baseUrl}/${employee.id}`, { ...employee, status: 'On leave' });
    assert.equal(response.status, 200);

    const updated = (await listEmployees()).find(item => item.id === employee.id);
    assert.equal(updated.status, 'On leave');
});

test('role change: updating a job title keeps the rest of the record intact', async () => {
    const employee = await (await send('POST', baseUrl, hire())).json();

    await send('PUT', `${baseUrl}/${employee.id}`, { ...employee, role: 'Senior QA Analyst' });

    const updated = (await listEmployees()).find(item => item.id === employee.id);
    assert.equal(updated.role, 'Senior QA Analyst');
    assert.equal(updated.email, employee.email);
    assert.equal(updated.startDate, employee.startDate);
});

test('offboarding: a removed employee no longer appears and cannot be edited', async () => {
    const employee = await (await send('POST', baseUrl, hire())).json();

    assert.equal((await send('DELETE', `${baseUrl}/${employee.id}`)).status, 204);
    assert.ok(!(await listEmployees()).some(item => item.id === employee.id));
    assert.equal((await send('PUT', `${baseUrl}/${employee.id}`, { ...employee, role: 'Ghost' })).status, 404);
});

test('email reuse: an address freed by offboarding can be used by a new hire', async () => {
    const email = `reused.${Math.random().toString(36).slice(2)}@northstar.co`;
    const first = await (await send('POST', baseUrl, hire({ email }))).json();
    await send('DELETE', `${baseUrl}/${first.id}`);

    const response = await send('POST', baseUrl, hire({ email }));
    assert.equal(response.status, 201);
});

test('email conflict: an edit cannot move a person onto another person\'s email', async () => {
    const existing = await (await send('POST', baseUrl, hire())).json();
    const other = await (await send('POST', baseUrl, hire())).json();

    const response = await send('PUT', `${baseUrl}/${other.id}`, { ...other, email: existing.email });
    assert.equal(response.status, 409);
    assert.equal((await listEmployees()).find(item => item.id === other.id).email, other.email);
});
