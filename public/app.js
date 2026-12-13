const avatarColors = [
  ['#f6d8cb', '#7d493b'], ['#dce7f3', '#4b6584'], ['#e8e4f2', '#655989'],
  ['#f8e6bd', '#8a692c'], ['#d9eee6', '#3c7161'], ['#f4dfe8', '#8b526c']
];
const elements = {
  rows: document.getElementById('employeeRows'),
  empty: document.getElementById('emptyState'),
  search: document.getElementById('searchInput'),
  department: document.getElementById('departmentFilter'),
  dialog: document.getElementById('employeeDialog'),
  form: document.getElementById('employeeForm'),
  toast: document.getElementById('toast'),
  toastMessage: document.getElementById('toastMessage')
};
let employees = [];
let toastTimer;

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers }
  });
  const result = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(result?.error || 'The request could not be completed.');
  return result;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function initials(employee) {
  return `${employee.firstName.trim().charAt(0)}${employee.lastName.trim().charAt(0)}`.toUpperCase();
}

function avatarStyle(employee) {
  const colorIndex = [...employee.id].reduce((sum, character) => sum + character.charCodeAt(0), 0) % avatarColors.length;
  return `background:${avatarColors[colorIndex][0]};color:${avatarColors[colorIndex][1]}`;
}

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(`${value}T00:00:00Z`));
}

function showToast(message) {
  elements.toastMessage.textContent = message;
  elements.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove('visible'), 2600);
}

function render() {
  const query = elements.search.value.trim().toLowerCase();
  const selectedDepartment = elements.department.value;
  const visibleEmployees = employees.filter(employee => {
    const searchable = `${employee.firstName} ${employee.lastName} ${employee.email} ${employee.role} ${employee.department}`.toLowerCase();
    return searchable.includes(query) && (!selectedDepartment || employee.department === selectedDepartment);
  }).sort((left, right) => left.lastName.localeCompare(right.lastName) || left.firstName.localeCompare(right.firstName));

  document.getElementById('totalCount').textContent = employees.length;
  document.getElementById('activeCount').textContent = employees.filter(employee => employee.status === 'Active').length;
  document.getElementById('leaveCount').textContent = employees.filter(employee => employee.status === 'On leave').length;
  document.getElementById('departmentCount').textContent = new Set(employees.map(employee => employee.department.trim()).filter(Boolean)).size;

  const departments = [...new Set(employees.map(employee => employee.department.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const currentDepartment = elements.department.value;
  elements.department.innerHTML = '<option value="">All departments</option>' + departments
    .map(department => `<option value="${escapeHtml(department)}">${escapeHtml(department)}</option>`).join('');
  elements.department.value = departments.includes(currentDepartment) ? currentDepartment : '';

  elements.rows.innerHTML = visibleEmployees.map(employee => {
    const statusClass = employee.status === 'On leave' ? 'leave' : employee.status === 'Inactive' ? 'inactive' : '';
    return `<tr>
      <td><div class="employee-cell"><span class="avatar" style="${avatarStyle(employee)}">${escapeHtml(initials(employee))}</span><div><p class="employee-name">${escapeHtml(employee.firstName)} ${escapeHtml(employee.lastName)}</p><p class="employee-email">${escapeHtml(employee.email)}</p></div></div></td>
      <td><span class="role-name">${escapeHtml(employee.role)}</span></td>
      <td>${escapeHtml(employee.department)}</td>
      <td><span class="status ${statusClass}">${escapeHtml(employee.status)}</span></td>
      <td>${escapeHtml(formatDate(employee.startDate))}</td>
      <td><div class="row-actions"><button class="icon-button" type="button" data-action="edit" data-id="${escapeHtml(employee.id)}" aria-label="Edit ${escapeHtml(employee.firstName)} ${escapeHtml(employee.lastName)}" title="Edit employee"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button><button class="icon-button delete-button" type="button" data-action="delete" data-id="${escapeHtml(employee.id)}" aria-label="Delete ${escapeHtml(employee.firstName)} ${escapeHtml(employee.lastName)}" title="Delete employee"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></svg></button></div></td>
    </tr>`;
  }).join('');
  elements.empty.hidden = visibleEmployees.length !== 0;
  document.getElementById('resultCount').textContent = `Showing ${visibleEmployees.length} of ${employees.length} ${employees.length === 1 ? 'employee' : 'employees'}`;
}

async function loadEmployees() {
  try {
    employees = await request('/api/employees');
    render();
  } catch (error) {
    elements.empty.textContent = 'Could not load employees. Check that the server is running and try refreshing.';
    elements.empty.hidden = false;
    showToast(error.message);
  }
}

function openForm(employee) {
  elements.form.reset();
  document.getElementById('employeeId').value = employee ? employee.id : '';
  document.getElementById('dialogTitle').textContent = employee ? 'Edit employee' : 'Add employee';
  document.querySelector('.dialog-description').textContent = employee
    ? 'Update this person\'s directory details.'
    : 'Add someone new to your people directory.';
  document.getElementById('saveButton').textContent = employee ? 'Save changes' : 'Save employee';
  if (employee) {
    for (const field of ['firstName', 'lastName', 'email', 'role', 'department', 'status', 'startDate']) {
      document.getElementById(field).value = employee[field];
    }
  } else {
    document.getElementById('startDate').value = new Date().toISOString().slice(0, 10);
  }
  elements.dialog.showModal();
  document.getElementById('firstName').focus();
}

document.getElementById('today').textContent = new Intl.DateTimeFormat(undefined, {
  weekday: 'long', month: 'long', day: 'numeric'
}).format(new Date());
document.getElementById('addEmployeeButton').addEventListener('click', () => openForm());
document.getElementById('closeDialogButton').addEventListener('click', () => elements.dialog.close());
document.getElementById('cancelButton').addEventListener('click', () => elements.dialog.close());
elements.search.addEventListener('input', render);
elements.department.addEventListener('change', render);
document.getElementById('refreshButton').addEventListener('click', () => {
  loadEmployees();
  showToast('Refreshing employee directory.');
});

elements.rows.addEventListener('click', async event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const employee = employees.find(item => item.id === button.dataset.id);
  if (!employee) return;
  if (button.dataset.action === 'edit') {
    openForm(employee);
    return;
  }
  if (!window.confirm(`Remove ${employee.firstName} ${employee.lastName} from the directory?`)) return;
  try {
    await request(`/api/employees/${encodeURIComponent(employee.id)}`, { method: 'DELETE' });
    employees = employees.filter(item => item.id !== employee.id);
    render();
    showToast('Employee removed.');
  } catch (error) {
    showToast(error.message);
  }
});

elements.form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!elements.form.reportValidity()) return;
  const id = document.getElementById('employeeId').value;
  const employee = Object.fromEntries(
    ['firstName', 'lastName', 'email', 'role', 'department', 'status', 'startDate']
      .map(field => [field, document.getElementById(field).value.trim()])
  );
  const emailInput = document.getElementById('email');
  emailInput.setCustomValidity('');
  try {
    const savedEmployee = await request(id ? `/api/employees/${encodeURIComponent(id)}` : '/api/employees', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(employee)
    });
    if (id) {
      employees = employees.map(item => item.id === id ? savedEmployee : item);
    } else {
      employees.push(savedEmployee);
    }
    render();
    elements.dialog.close();
    showToast(id ? 'Employee details updated.' : 'Employee added to the directory.');
  } catch (error) {
    if (error.message.toLowerCase().includes('email')) {
      emailInput.setCustomValidity(error.message);
      emailInput.reportValidity();
    } else {
      showToast(error.message);
    }
  }
});

document.getElementById('email').addEventListener('input', event => event.currentTarget.setCustomValidity(''));
elements.dialog.addEventListener('click', event => {
  if (event.target === elements.dialog) elements.dialog.close();
});
loadEmployees();