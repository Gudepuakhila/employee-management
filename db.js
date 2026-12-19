const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const dataDirectory = process.env.DATA_DIR || path.join(__dirname, 'data');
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

function serialize(employees) {
  return `${JSON.stringify(employees, null, 2)}\n`;
}

function ensureDataFile() {
  fs.mkdirSync(dataDirectory, { recursive: true });
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, serialize(starterEmployees), 'utf8');
  }
}

function readEmployees() {
  ensureDataFile();
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

function writeEmployees(employees) {
  ensureDataFile();
  fs.writeFileSync(dataFile, serialize(employees), 'utf8');
}

function listEmployees() {
  return readEmployees();
}

function createEmployee(employee) {
  const employees = readEmployees();
  const created = { id: `p-${randomUUID()}`, ...employee };
  employees.push(created);
  writeEmployees(employees);
  return created;
}

function updateEmployee(id, updates) {
  const employees = readEmployees();
  const index = employees.findIndex(employee => employee.id === id);
  if (index === -1) return null;
  employees[index] = { ...employees[index], ...updates, id };
  writeEmployees(employees);
  return employees[index];
}

function deleteEmployee(id) {
  const employees = readEmployees();
  const remaining = employees.filter(employee => employee.id !== id);
  if (remaining.length === employees.length) return false;
  writeEmployees(remaining);
  return true;
}

module.exports = { listEmployees, createEmployee, updateEmployee, deleteEmployee };