const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'employees-e2e-test-'));
process.env.DATA_DIR = dataDir;
const { server } = require('../../server');

let rootUrl;

const startServer = async () => {
    await new Promise(resolve => server.listen(0, resolve));
    rootUrl = `http://127.0.0.1:${server.address().port}`;
};

const stopServer = () => new Promise(resolve => server.close(resolve));

before(startServer);

after(async () => {
    await stopServer();
    fs.rmSync(dataDir, { recursive: true, force: true });
});

const api = (method, pathname, body) =>
    fetch(`${rootUrl}${pathname}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
    });

test('the directory page and its script load from the server', async () => {
    const page = await fetch(`${rootUrl}/`);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /<title>People Desk \| Employee Directory<\/title>/);
    assert.match(html, /<script src="\/app\.js" defer><\/script>/);

    const script = await fetch(`${rootUrl}/app.js`);
    assert.equal(script.status, 200);
    assert.match(script.headers.get('content-type'), /javascript/);
});

test('the page loads the directory and the seeded employees are listed', async () => {
    const response = await api('GET', '/api/employees');
    const employees = await response.json();
    assert.equal(response.status, 200);
    assert.ok(employees.length >= 8);
    assert.ok(employees.every(item => item.id && item.email && item.status));
});

test('add, edit and remove an employee through the same calls the page makes', async () => {
    const email = `e2e.${Math.random().toString(36).slice(2)}@northstar.co`;

    const created = await api('POST', '/api/employees', {
        firstName: 'Lena',
        lastName: 'Park',
        email,
        role: 'Data Analyst',
        department: 'Finance',
        status: 'Active',
        startDate: '2025-07-01'
    });
    assert.equal(created.status, 201);
    const employee = await created.json();

    const edited = await api('PUT', `/api/employees/${encodeURIComponent(employee.id)}`, {
        ...employee,
        status: 'On leave'
    });
    assert.equal(edited.status, 200);
    assert.equal((await edited.json()).status, 'On leave');

    const removed = await api('DELETE', `/api/employees/${encodeURIComponent(employee.id)}`);
    assert.equal(removed.status, 204);

    const remaining = await (await api('GET', '/api/employees')).json();
    assert.ok(!remaining.some(item => item.id === employee.id));
});

test('a validation error from the server is returned with a message the page can show', async () => {
    const response = await api('POST', '/api/employees', {
        firstName: 'Lena',
        lastName: 'Park',
        email: 'not-an-email',
        role: 'Data Analyst',
        department: 'Finance',
        status: 'Active',
        startDate: '2025-07-01'
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, 'Enter a valid email address.');
});

test('changes survive a server restart', async () => {
    const email = `restart.${Math.random().toString(36).slice(2)}@northstar.co`;
    const created = await api('POST', '/api/employees', {
        firstName: 'Omar',
        lastName: 'Haddad',
        email,
        role: 'Designer',
        department: 'Design',
        status: 'Inactive',
        startDate: '2023-05-15'
    });
    const employee = await created.json();

    await stopServer();
    await startServer();

    const employees = await (await api('GET', '/api/employees')).json();
    const restored = employees.find(item => item.id === employee.id);
    assert.ok(restored);
    assert.equal(restored.email, email);
    assert.equal(restored.status, 'Inactive');
});
