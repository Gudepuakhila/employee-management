const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'employees-db-unit-'));
const dataDirectory = path.join(root, 'nested', 'data');
const dataFile = path.join(dataDirectory, 'employees.json');
process.env.DATA_DIR = dataDirectory;
const db = require('../../db');

const sample = overrides => ({
    firstName: 'Priya',
    lastName: 'Nair',
    email: `priya.${Math.random().toString(36).slice(2)}@northstar.co`,
    role: 'Analyst',
    department: 'Finance',
    status: 'Active',
    startDate: '2024-04-01',
    ...overrides
});

before(() => {
    fs.mkdirSync(root, { recursive: true });
});

beforeEach(() => {
    fs.rmSync(dataDirectory, { recursive: true, force: true });
});

after(() => {
    fs.rmSync(root, { recursive: true, force: true });
});

test('listEmployees creates the data folder and seeds the eight starter employees', () => {
    const employees = db.listEmployees();

    assert.ok(fs.existsSync(dataFile));
    assert.equal(employees.length, 8);
    assert.deepEqual(employees.map(item => item.id), [
        'p-1001', 'p-1002', 'p-1003', 'p-1004', 'p-1005', 'p-1006', 'p-1007', 'p-1008'
    ]);
});

test('listEmployees does not overwrite an existing data file', () => {
    fs.mkdirSync(dataDirectory, { recursive: true });
    fs.writeFileSync(dataFile, JSON.stringify([{ id: 'p-9', firstName: 'Only' }]), 'utf8');

    assert.deepEqual(db.listEmployees(), [{ id: 'p-9', firstName: 'Only' }]);
});

test('createEmployee returns the record with a generated p- prefixed id and stores it', () => {
    const input = sample({ firstName: 'Ravi' });
    const created = db.createEmployee(input);

    assert.match(created.id, /^p-[0-9a-f-]{36}$/);
    assert.equal(created.firstName, 'Ravi');
    assert.equal(created.email, input.email);
    assert.ok(db.listEmployees().some(item => item.id === created.id));
});

test('createEmployee gives each new record a different id', () => {
    const first = db.createEmployee(sample());
    const second = db.createEmployee(sample());

    assert.notEqual(first.id, second.id);
});

test('createEmployee appends to the end of the list without changing existing records', () => {
    const before = db.listEmployees();
    db.createEmployee(sample());
    const after = db.listEmployees();

    assert.equal(after.length, before.length + 1);
    assert.deepEqual(after.slice(0, before.length), before);
});

test('updateEmployee merges changes into the record and keeps the original id', () => {
    const updated = db.updateEmployee('p-1001', { status: 'Inactive', id: 'p-hijack' });

    assert.equal(updated.id, 'p-1001');
    assert.equal(updated.status, 'Inactive');
    assert.equal(updated.firstName, 'Maya');
    assert.equal(db.listEmployees().find(item => item.id === 'p-1001').status, 'Inactive');
});

test('updateEmployee returns null and changes nothing for an unknown id', () => {
    const before = db.listEmployees();

    assert.equal(db.updateEmployee('p-missing', { role: 'Ghost' }), null);
    assert.deepEqual(db.listEmployees(), before);
});

test('deleteEmployee removes the record and returns true', () => {
    assert.equal(db.deleteEmployee('p-1002'), true);

    const ids = db.listEmployees().map(item => item.id);
    assert.ok(!ids.includes('p-1002'));
    assert.equal(ids.length, 7);
});

test('deleteEmployee returns false and changes nothing for an unknown id', () => {
    const before = db.listEmployees();

    assert.equal(db.deleteEmployee('p-missing'), false);
    assert.deepEqual(db.listEmployees(), before);
});

test('writes are saved as indented JSON with a trailing newline', () => {
    db.createEmployee(sample());
    const raw = fs.readFileSync(dataFile, 'utf8');

    assert.ok(raw.endsWith('\n'));
    assert.equal(raw, `${JSON.stringify(JSON.parse(raw), null, 2)}\n`);
});
