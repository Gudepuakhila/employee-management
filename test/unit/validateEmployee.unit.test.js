const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateEmployee } = require('../../server');

const valid = overrides => ({
    firstName: 'Maya',
    lastName: 'Chen',
    email: 'maya.chen@northstar.co',
    role: 'Product Designer',
    department: 'Design',
    status: 'Active',
    startDate: '2022-03-14',
    ...overrides
});

test('rejects input that is not a plain object', () => {
    for (const input of [null, undefined, 'text', 42, true, ['array']]) {
        assert.deepEqual(validateEmployee(input), { error: 'Employee details are required.' });
    }
});

test('rejects each required field when it is missing, blank, or not a string', () => {
    const fields = ['firstName', 'lastName', 'email', 'role', 'department', 'status', 'startDate'];
    for (const field of fields) {
        for (const value of [undefined, '', '   ', 7, null]) {
            assert.deepEqual(validateEmployee(valid({ [field]: value })), { error: `${field} is required.` }, `${field}=${value}`);
        }
    }
});

test('trims surrounding whitespace and returns only the known fields', () => {
    const { employee, error } = validateEmployee({ ...valid({ firstName: '  Maya  ' }), extra: 'dropped' });

    assert.equal(error, undefined);
    assert.equal(employee.firstName, 'Maya');
    assert.deepEqual(Object.keys(employee).sort(), [
        'department', 'email', 'firstName', 'lastName', 'role', 'startDate', 'status'
    ]);
});

test('reports a missing field before checking the format of other fields', () => {
    assert.deepEqual(validateEmployee(valid({ email: 'bad', status: 'Nope', role: '' })), {
        error: 'role is required.'
    });
});

test('accepts common valid email addresses', () => {
    for (const email of ['a@b.co', 'first.last+tag@sub.example.org']) {
        assert.ok(validateEmployee(valid({ email })).employee, email);
    }
});

test('rejects malformed email addresses', () => {
    for (const email of ['plainaddress', 'a@b', 'a b@example.com', 'a@b.', '@example.com']) {
        assert.deepEqual(validateEmployee(valid({ email })), { error: 'Enter a valid email address.' }, email);
    }
});

test('accepts each allowed status and rejects other spellings', () => {
    for (const status of ['Active', 'On leave', 'Inactive']) {
        assert.ok(validateEmployee(valid({ status })).employee, status);
    }
    for (const status of ['active', 'ON LEAVE', 'Retired', 'On_leave']) {
        assert.deepEqual(validateEmployee(valid({ status })), { error: 'Choose a valid employee status.' }, status);
    }
});

test('accepts a real calendar date in YYYY-MM-DD format', () => {
    assert.ok(validateEmployee(valid({ startDate: '2024-02-29' })).employee);
});

test('rejects start dates that are not YYYY-MM-DD or not real dates', () => {
    for (const startDate of ['2024-1-05', '05-01-2024', '2024/01/05', '2024-13-01', '2024-01-05T00:00', 'yesterday']) {
        assert.deepEqual(validateEmployee(valid({ startDate })), { error: 'Enter a valid start date.' }, startDate);
    }
});

test('enforces maximum lengths: exact limit passes, one more character fails', () => {
    const limits = { firstName: 60, lastName: 60, role: 80, department: 60 };
    for (const [field, max] of Object.entries(limits)) {
        assert.ok(validateEmployee(valid({ [field]: 'a'.repeat(max) })).employee, `${field} at limit`);
        assert.deepEqual(
            validateEmployee(valid({ [field]: 'a'.repeat(max + 1) })),
            { error: `${field} must be ${max} characters or fewer.` }
        );
    }
});

test('enforces the email length limit of 120 characters', () => {
    const atLimit = `${'a'.repeat(120 - '@example.com'.length)}@example.com`;
    assert.equal(atLimit.length, 120);
    assert.ok(validateEmployee(valid({ email: atLimit })).employee);

    const overLimit = `${'a'.repeat(121 - '@example.com'.length)}@example.com`;
    assert.deepEqual(validateEmployee(valid({ email: overLimit })), { error: 'email must be 120 characters or fewer.' });
});

test('length is checked after trimming, so padding does not count against the limit', () => {
    const { employee } = validateEmployee(valid({ role: `  ${'a'.repeat(80)}  ` }));
    assert.equal(employee.role.length, 80);
});
