const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const dataDirectory = process.env.EMPLOYEES_DATA_DIR
  ? path.resolve(process.env.EMPLOYEES_DATA_DIR)
  : path.join(__dirname, 'data');
const dataFile = path.join(dataDirectory, 'employees.json');
const starterEmployees = [
  { id: 'p-1001', firstName: 'Maya', lastName: 'Chen', email: 'maya.chen@northstar.co', role: 'Product Designer', department: 'Design', status: 'Active', startDate: '2022-03-14' },
  { id: 'p-1002', firstName: 'Jordan', lastName: 'Lee', email: 'jordan.lee@northstar.co', role: 'Engineering Lead', department: 'Engineering', status: 'Active', startDate: '2021-08-02' },
  { id: 'p-1003', firstName: 'Amara', lastName: 'Okafor', email: 'amara.okafor@northstar.co', role: 'People Partner', department: 'People', status: 'Active', startDate: '2023-01-09' },
  { id: 'p-1004', firstName: 'Theo', lastName: 'Martin', email: 'theo.martin@northstar.co', role: 'Finance Analyst', department: 'Finance', status: 'On leave', startDate: '2022-11-21' },
  { id: 'p-1005', firstName: 'Sofia', lastName: 'Rivera', email: 'sofia.rivera@northstar.co', role: 'Content Strategist', department: 'Marketing', status: 'Active', startDate: '2024-02-05' },
  { id: 'p-1006', firstName: 'Ethan', lastName: 'Brooks', email: 'ethan.brooks@northstar.co', role: 'Software Engineer', department: 'Engineering', status: 'Active', startDate: '2023-06-12' },
  { id: 'p-1007', firstName: 'Nina', lastName: 'Patel', email: 'nina.patel@northstar.co', role: 'Account Executive', department: 'Sales', status: 'Inactive', startDate: '2020-09-28' },
  { id: 'p-1008', firstName: 'Caleb', lastName: 'Wong', email: 'caleb.wong@northstar.co', role: 'Operations Manager', department: 'Operations', status: 'Active', startDate: '2021-04-19' }
];

async function renameWithRetry(from, to) {
  // Windows can briefly reject replacing a file that a reader still has open.
  for (let attempt = 0; ; attempt += 1) {
    try {
      await fs.rename(from, to);
      return;
    } catch (error) {
      if (attempt >= 10 || !['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) throw error;
      await new Promise(resolve => setTimeout(resolve, 10 * (attempt + 1)));
    }
  }
}

async function writeFileAtomic(filePath, contents) {
  const tempFile = `${filePath}.tmp-${process.pid}-${randomUUID()}`;
  const handle = await fs.open(tempFile, 'w');
  try {
    await handle.writeFile(contents, 'utf8');
    await handle.sync();
  } finally {
    await handle.close();
  }
  try {
    await renameWithRetry(tempFile, filePath);
  } catch (error) {
    await fs.rm(tempFile, { force: true });
    throw error;
  }
}

function serialize(employees) {
  return `${JSON.stringify(employees, null, 2)}\n`;
}

let dataFileReady = null;

function ensureDataFile() {
  dataFileReady ??= (async () => {
    await fs.mkdir(dataDirectory, { recursive: true });
    try {
      await fs.access(dataFile);
    } catch {
      await writeFileAtomic(dataFile, serialize(starterEmployees));
    }
  })().catch(error => {
    dataFileReady = null;
    throw error;
  });
  return dataFileReady;
}

async function readEmployees() {
  await ensureDataFile();
  return JSON.parse(await fs.readFile(dataFile, 'utf8'));
}

async function writeEmployees(employees) {
  await writeFileAtomic(dataFile, serialize(employees));
}

async function listEmployees() {
  return readEmployees();
}

let writeQueue = Promise.resolve();

// Serializes read-modify-write cycles so concurrent mutations cannot lose updates.
function runExclusive(task) {
  const result = writeQueue.then(task);
  writeQueue = result.catch(() => {});
  return result;
}

function duplicateEmailError() {
  return Object.assign(new Error('An employee with this email is already in the directory.'), { statusCode: 409 });
}

function hasEmail(employees, email, exceptId) {
  const normalized = email.toLowerCase();
  return employees.some(item => item.id !== exceptId && item.email.toLowerCase() === normalized);
}

function createEmployee(employee) {
  return runExclusive(async () => {
    const employees = await readEmployees();
    if (hasEmail(employees, employee.email)) throw duplicateEmailError();
    const created = { id: `p-${randomUUID()}`, ...employee };
    employees.push(created);
    await writeEmployees(employees);
    return created;
  });
}

function updateEmployee(id, updates) {
  return runExclusive(async () => {
    const employees = await readEmployees();
    const index = employees.findIndex(employee => employee.id === id);
    if (index === -1) return null;
    if (updates.email && hasEmail(employees, updates.email, id)) throw duplicateEmailError();
    employees[index] = { ...employees[index], ...updates, id };
    await writeEmployees(employees);
    return employees[index];
  });
}

function deleteEmployee(id) {
  return runExclusive(async () => {
    const employees = await readEmployees();
    const remaining = employees.filter(employee => employee.id !== id);
    if (remaining.length === employees.length) return false;
    await writeEmployees(remaining);
    return true;
  });
}

module.exports = { listEmployees, createEmployee, updateEmployee, deleteEmployee };