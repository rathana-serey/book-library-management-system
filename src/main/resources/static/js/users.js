const USERS_API = '/api/users';
const PAGE_SIZE = 6;

let allUsers = [];
let currentPage = 1;
let editingId = null;
let statusTargetId = null;
let statusTargetEnabled = null;
let userFormModalInstance = null;
let viewUserModalInstance = null;
let statusUserModalInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
    userFormModalInstance = new bootstrap.Modal(document.getElementById('userFormModal'));
    viewUserModalInstance = new bootstrap.Modal(document.getElementById('viewUserModal'));
    statusUserModalInstance = new bootstrap.Modal(document.getElementById('statusUserModal'));

    bindEvents();
    await Promise.all([loadSummary(), loadUsers()]);
});

function bindEvents() {
    document.getElementById('openAddUserBtn').addEventListener('click', openAddModal);
    document.getElementById('userForm').addEventListener('submit', saveUser);
    document.getElementById('confirmStatusBtn').addEventListener('click', confirmStatusChange);
    document.getElementById('userFormModal').addEventListener('hidden.bs.modal', resetUserForm);

    const searchInput = document.getElementById('searchInput');
    const roleFilter = document.getElementById('roleFilter');
    const statusFilter = document.getElementById('statusFilter');
    const clearBtn = document.getElementById('clearFilterBtn');

    document.getElementById('filterForm').addEventListener('submit', (event) => {
        event.preventDefault();
        currentPage = 1;
        loadUsers();
    });

    roleFilter.addEventListener('change', () => {
        currentPage = 1;
        updateClearButton();
        loadUsers();
    });

    statusFilter.addEventListener('change', () => {
        currentPage = 1;
        updateClearButton();
        loadUsers();
    });

    searchInput.addEventListener('input', updateClearButton);

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        roleFilter.value = '';
        statusFilter.value = '';
        updateClearButton();
        currentPage = 1;
        loadUsers();
    });
}

function updateClearButton() {
    const hasSearch = document.getElementById('searchInput').value.trim().length > 0;
    const hasRole = document.getElementById('roleFilter').value !== '';
    const hasStatus = document.getElementById('statusFilter').value !== '';
    document.getElementById('clearFilterBtn').classList.toggle(
        'd-none',
        !hasSearch && !hasRole && !hasStatus
    );
}

async function loadSummary() {
    try {
        const response = await fetch(`${USERS_API}/summary`);
        if (!response.ok) throw new Error('Failed to load user summary.');
        const summary = await response.json();
        document.getElementById('statTotalUsers').textContent = summary.totalUsers ?? 0;
        document.getElementById('statAdmins').textContent = summary.admins ?? 0;
        document.getElementById('statLibrarians').textContent = summary.librarians ?? 0;
        document.getElementById('statMembers').textContent = summary.members ?? 0;
    } catch (error) {
        showPageAlert(error.message || 'Could not load user summary.', 'danger');
    }
}

async function loadUsers() {
    const tbody = document.getElementById('userTableBody');
    const params = new URLSearchParams();
    const keyword = document.getElementById('searchInput').value.trim();
    const role = document.getElementById('roleFilter').value;
    const enabled = document.getElementById('statusFilter').value;

    if (keyword) params.set('keyword', keyword);
    if (role) params.set('role', role);
    if (enabled) params.set('enabled', enabled);

    try {
        const query = params.toString();
        const response = await fetch(`${USERS_API}${query ? `?${query}` : ''}`);
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Failed to load users.');
        }

        allUsers = await response.json();
        currentPage = 1;
        renderTable();
    } catch (error) {
        allUsers = [];
        tbody.innerHTML = `
            <tr><td colspan="7" class="text-center py-5 text-danger">
                ${escapeHtml(error.message || 'Could not load users.')}
            </td></tr>`;
        renderPagination(0);
    }
}

function renderTable() {
    const tbody = document.getElementById('userTableBody');
    const total = allUsers.length;

    if (total === 0) {
        tbody.innerHTML = `
            <tr><td colspan="7" class="text-center py-5 text-muted">
                <i class="bi bi-person-x fs-3 d-block mb-2"></i>No users found.
            </td></tr>`;
        renderPagination(0);
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    if (currentPage > totalPages) currentPage = totalPages;

    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const pageItems = allUsers.slice(startIndex, startIndex + PAGE_SIZE);

    tbody.innerHTML = pageItems.map((user, index) => `
        <tr>
            <td class="text-muted">${startIndex + index + 1}</td>
            <td class="fw-semibold">${escapeHtml(user.fullName)}</td>
            <td class="text-muted">${escapeHtml(user.email)}</td>
            <td>${renderRoleBadge(user.role)}</td>
            <td>${renderStatusBadge(user.enabled)}</td>
            <td class="small text-muted">${formatDateTime(user.createdAt)}</td>
            <td class="text-end text-nowrap">
                <div class="d-inline-flex gap-1">
                    <button type="button" class="btn btn-outline-secondary btn-sm lib-action-btn"
                            title="View" onclick="openViewModal(${user.id})">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button type="button" class="btn btn-outline-primary btn-sm lib-action-btn"
                            title="Edit" onclick="openEditModal(${user.id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button type="button"
                            class="btn ${user.enabled ? 'btn-outline-danger' : 'btn-outline-success'} btn-sm lib-action-btn"
                            title="${user.enabled ? 'Disable' : 'Enable'}"
                            onclick="openStatusModal(${user.id})">
                        <i class="bi ${user.enabled ? 'bi-slash-circle' : 'bi-check-circle'}"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');

    renderPagination(total);
}

function renderRoleBadge(role) {
    const classes = {
        ADMIN: 'text-bg-primary',
        LIBRARIAN: 'text-bg-info',
        MEMBER: 'text-bg-secondary'
    };
    return `<span class="badge ${classes[role] || 'text-bg-secondary'}">${escapeHtml(role)}</span>`;
}

function renderStatusBadge(enabled) {
    return enabled
        ? '<span class="lib-stock-badge lib-stock-ok">Active</span>'
        : '<span class="lib-stock-badge lib-stock-empty">Inactive</span>';
}

function renderPagination(total) {
    const summaryEl = document.getElementById('paginationSummary');
    const listEl = document.getElementById('paginationList');

    if (total === 0) {
        summaryEl.textContent = 'Showing 0 users';
        listEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, total);
    summaryEl.textContent = `Showing ${start} to ${end} of ${total} users`;

    let html = `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <button class="page-link" type="button" onclick="goToPage(${currentPage - 1})" aria-label="Previous">
                <i class="bi bi-chevron-left"></i>
            </button>
        </li>`;

    for (let page = 1; page <= totalPages; page++) {
        html += `
            <li class="page-item ${page === currentPage ? 'active' : ''}">
                <button class="page-link" type="button" onclick="goToPage(${page})">${page}</button>
            </li>`;
    }

    html += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <button class="page-link" type="button" onclick="goToPage(${currentPage + 1})" aria-label="Next">
                <i class="bi bi-chevron-right"></i>
            </button>
        </li>`;

    listEl.innerHTML = html;
}

function goToPage(page) {
    const totalPages = Math.ceil(allUsers.length / PAGE_SIZE);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderTable();
}

function openAddModal() {
    resetUserForm();
    document.getElementById('userRole').innerHTML = `
        <option value="LIBRARIAN">Librarian</option>
        <option value="MEMBER">Member</option>`;
    document.getElementById('userPassword').required = true;
    document.getElementById('passwordRequiredMark').classList.remove('d-none');
    document.getElementById('passwordHelp').textContent = 'Use at least 6 characters.';
    userFormModalInstance.show();
}

function openEditModal(id) {
    const user = allUsers.find((item) => item.id === id);
    if (!user) return;

    editingId = id;
    document.getElementById('userFormModalLabel').textContent = 'Edit User';
    document.getElementById('userSubmitBtn').textContent = 'Update User';
    document.getElementById('userFullName').value = user.fullName;
    document.getElementById('userEmail').value = user.email;
    document.getElementById('userPassword').value = '';
    document.getElementById('userPassword').required = false;
    document.getElementById('passwordRequiredMark').classList.add('d-none');
    document.getElementById('passwordHelp').textContent = 'Leave blank to keep the current password.';
    document.getElementById('userRole').innerHTML = `
        <option value="ADMIN">Admin</option>
        <option value="LIBRARIAN">Librarian</option>
        <option value="MEMBER">Member</option>`;
    document.getElementById('userRole').value = user.role;
    userFormModalInstance.show();
}

function openViewModal(id) {
    const user = allUsers.find((item) => item.id === id);
    if (!user) return;
    document.getElementById('viewFullName').textContent = user.fullName;
    document.getElementById('viewEmail').textContent = user.email;
    document.getElementById('viewRole').textContent = user.role;
    document.getElementById('viewStatus').textContent = user.enabled ? 'Active' : 'Inactive';
    document.getElementById('viewCreatedAt').textContent = formatDateTime(user.createdAt);
    viewUserModalInstance.show();
}

function openStatusModal(id) {
    const user = allUsers.find((item) => item.id === id);
    if (!user) return;

    statusTargetId = id;
    statusTargetEnabled = !user.enabled;
    const nextStatus = statusTargetEnabled ? 'enable' : 'disable';
    document.getElementById('statusModalMessage').textContent =
        `Are you sure you want to ${nextStatus} ${user.fullName}'s account?`;
    const confirmBtn = document.getElementById('confirmStatusBtn');
    confirmBtn.textContent = statusTargetEnabled ? 'Enable Account' : 'Disable Account';
    confirmBtn.className = statusTargetEnabled
        ? 'btn btn-success px-4'
        : 'btn btn-danger px-4';
    document.getElementById('statusModalErrorAlert').classList.add('d-none');
    statusUserModalInstance.show();
}

async function saveUser(event) {
    event.preventDefault();
    const errorAlert = document.getElementById('userModalErrorAlert');
    errorAlert.classList.add('d-none');

    const currentUser = allUsers.find((item) => item.id === editingId);
    const payload = {
        fullName: document.getElementById('userFullName').value.trim(),
        email: document.getElementById('userEmail').value.trim(),
        password: document.getElementById('userPassword').value,
        role: document.getElementById('userRole').value,
        enabled: currentUser?.enabled ?? true
    };

    const isEdit = editingId !== null;
    const url = isEdit ? `${USERS_API}/${editingId}` : USERS_API;
    const submitBtn = document.getElementById('userSubmitBtn');
    submitBtn.disabled = true;

    try {
        const response = await fetch(url, {
            method: isEdit ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Could not save user.');
        }

        userFormModalInstance.hide();
        window.LibToast.success(
            isEdit ? 'User updated successfully.' : 'User created successfully.'
        );
        await Promise.all([loadSummary(), loadUsers()]);
    } catch (error) {
        errorAlert.textContent = error.message || 'Could not save user.';
        errorAlert.classList.remove('d-none');
    } finally {
        submitBtn.disabled = false;
    }
}

async function confirmStatusChange() {
    if (statusTargetId === null) return;
    const confirmBtn = document.getElementById('confirmStatusBtn');
    const errorAlert = document.getElementById('statusModalErrorAlert');
    confirmBtn.disabled = true;
    errorAlert.classList.add('d-none');

    try {
        const response = await fetch(`${USERS_API}/${statusTargetId}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: statusTargetEnabled })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Could not update account status.');
        }

        statusUserModalInstance.hide();
        window.LibToast.success(
            statusTargetEnabled ? 'Account enabled.' : 'Account disabled.'
        );
        await Promise.all([loadSummary(), loadUsers()]);
    } catch (error) {
        errorAlert.textContent = error.message || 'Could not update account status.';
        errorAlert.classList.remove('d-none');
    } finally {
        confirmBtn.disabled = false;
    }
}

function resetUserForm() {
    editingId = null;
    document.getElementById('userForm').reset();
    document.getElementById('userFormModalLabel').textContent = 'Add User';
    document.getElementById('userSubmitBtn').textContent = 'Create User';
    document.getElementById('userModalErrorAlert').classList.add('d-none');
    document.getElementById('userRole').innerHTML = `
        <option value="LIBRARIAN">Librarian</option>
        <option value="MEMBER">Member</option>`;
}

function showPageAlert(message, type = 'success') {
    const alertEl = document.getElementById('pageAlert');
    const msgEl = document.getElementById('pageAlertMessage');
    alertEl.className = `alert alert-${type} d-flex align-items-center justify-content-between mb-3`;
    msgEl.textContent = message;
}

function hidePageAlert() {
    document.getElementById('pageAlert').classList.add('d-none');
}

function formatDateTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}
