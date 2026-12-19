const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validateEmployee } = require('../../server');

const html = fs.readFileSync(path.join(__dirname, '../../public/index.html'), 'utf8');

const inputMaxLength = id => {
    const match = html.match(new RegExp(`id="${id}"[^>]*maxlength="(\\d+)"`));
    return match ? Number(match[1]) : null;
};

const statusOptions = [...html.match(/<select class="form-control" id="status"[\s\S]*?<\/select>/)[0]
    .matchAll(/<option>([^<]+)<\/option>/g)].map(match => match[1]);

const baseEmployee = {
    firstName: 'A',
    lastName: 'B',
    email: 'a.b@example.com',
    role: 'Engineer',
    department: 'Engineering',
    status: 'Active',
    startDate: '2024-01-01'
};

test('status choices in the form are all accepted by the server', () => {
    assert.deepEqual(statusOptions, ['Active', 'On leave', 'Inactive']);
    for (const status of statusOptions) {
        assert.ok(validateEmployee({ ...baseEmployee, status }).employee, status);
    }
});

test('form field max lengths match the server limits', () => {
    for (const [field, limit] of [['firstName', 60], ['lastName', 60], ['email', 120], ['role', 80], ['department', 60]]) {
        assert.equal(inputMaxLength(field), limit, field);
        const tooLong = { ...baseEmployee, [field]: field === 'email' ? `${'a'.repeat(limit - 11)}@example.com` : 'a'.repeat(limit + 1) };
        assert.equal(validateEmployee(tooLong).error, `${field} must be ${limit} characters or fewer.`);
    }
});

test('every form field the script reads exists in the page', () => {
    const fields = ['firstName', 'lastName', 'email', 'role', 'department', 'status', 'startDate', 'employeeId'];
    for (const field of fields) {
        assert.match(html, new RegExp(`id="${field}"`), field);
    }
});

test('start date input is a date picker, matching the server date format', () => {
    assert.match(html, /id="startDate"[^>]*type="date"/);
    assert.ok(validateEmployee({ ...baseEmployee, startDate: '2024-06-30' }).employee);
});
