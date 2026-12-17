const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIRECTORY = path.join(__dirname, 'public');
const MAX_BODY_BYTES = 1024 * 1024;
const allowedStatuses = new Set(['Active', 'On leave', 'Inactive']);
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(data === null ? '' : JSON.stringify(data));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    let tooLarge = false;
    request.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        return;
      }
      body += chunk;
    });
    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Request body is too large.'), { statusCode: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error('Request body must be valid JSON.'), { statusCode: 400 }));
      }
    });
    request.on('error', reject);
  });
}

function validateEmployee(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Employee details are required.' };
  }

  const fields = ['firstName', 'lastName', 'email', 'role', 'department', 'status', 'startDate'];
  const employee = {};
  for (const field of fields) {
    if (typeof input[field] !== 'string' || !input[field].trim()) {
      return { error: `${field} is required.` };
    }
    employee[field] = input[field].trim();
  }

  if (!/^\S+@\S+\.\S+$/.test(employee.email)) return { error: 'Enter a valid email address.' };
  if (!allowedStatuses.has(employee.status)) return { error: 'Choose a valid employee status.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(employee.startDate) || Number.isNaN(Date.parse(`${employee.startDate}T00:00:00Z`))) {
    return { error: 'Enter a valid start date.' };
  }

  const maxLengths = { firstName: 60, lastName: 60, email: 120, role: 80, department: 60 };
  for (const [field, maxLength] of Object.entries(maxLengths)) {
    if (employee[field].length > maxLength) return { error: `${field} must be ${maxLength} characters or fewer.` };
  }
  return { employee };
}

function sendStaticFile(request, response, pathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendJson(response, 400, { error: 'Invalid URL path.' });
    return;
  }

  const requestedPath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIRECTORY, requestedPath);
  const relativePath = path.relative(PUBLIC_DIRECTORY, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    sendJson(response, 403, { error: 'Forbidden.' });
    return;
  }

  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) {
      sendJson(response, 404, { error: 'Not found.' });
      return;
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stats.size,
      'X-Content-Type-Options': 'nosniff'
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    fs.createReadStream(filePath).pipe(response);
  });
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname === '/api/employees' && request.method === 'GET') {
    sendJson(response, 200, await db.listEmployees());
    return;
  }

  if (pathname === '/api/employees' && request.method === 'POST') {
    const { employee, error } = validateEmployee(await readJsonBody(request));
    if (error) {
      sendJson(response, 400, { error });
      return;
    }
    const duplicate = (await db.listEmployees()).some(item => item.email.toLowerCase() === employee.email.toLowerCase());
    if (duplicate) {
      sendJson(response, 409, { error: 'An employee with this email is already in the directory.' });
      return;
    }
    sendJson(response, 201, await db.createEmployee(employee));
    return;
  }

  const employeeRoute = pathname.match(/^\/api\/employees\/([^/]+)$/);
  if (employeeRoute) {
    let id;
    try {
      id = decodeURIComponent(employeeRoute[1]);
    } catch {
      sendJson(response, 400, { error: 'Invalid employee ID.' });
      return;
    }

    if (request.method === 'PUT') {
      const { employee, error } = validateEmployee(await readJsonBody(request));
      if (error) {
        sendJson(response, 400, { error });
        return;
      }
      const duplicate = (await db.listEmployees()).some(item => item.id !== id && item.email.toLowerCase() === employee.email.toLowerCase());
      if (duplicate) {
        sendJson(response, 409, { error: 'An employee with this email is already in the directory.' });
        return;
      }
      const updated = await db.updateEmployee(id, employee);
      sendJson(response, updated ? 200 : 404, updated || { error: 'Employee not found.' });
      return;
    }

    if (request.method === 'DELETE') {
      if (!(await db.deleteEmployee(id))) {
        sendJson(response, 404, { error: 'Employee not found.' });
        return;
      }
      sendJson(response, 204, null);
      return;
    }
  }

  if (pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: 'API route not found.' });
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    sendJson(response, 405, { error: 'Method not allowed.' });
    return;
  }
  sendStaticFile(request, response, pathname);
}

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch(error => {
    if (response.headersSent) {
      response.destroy(error);
      return;
    }
    sendJson(response, error.statusCode || 500, {
      error: error.statusCode ? error.message : 'An unexpected server error occurred.'
    });
  });
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`Employee management app running at http://localhost:${PORT}`));
}

module.exports = { server, handleRequest, validateEmployee };