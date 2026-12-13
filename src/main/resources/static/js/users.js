const USERS_API = '/api/users';
let allUsers = [];
let editingId = null;

document.addEventListener('DOMContentLoaded', () => {
    loadUsers();
    document.getElementById('userForm').addEventListener('submit', saveUser);
});

async function loadUsers() {
    const tbody = document.getElementById('userTableBody');
    try {
        const response = await fetch(USERS_API);
        if (!response.ok) throw new Error('Failed to load users.');
        const users = await response.json();
        allUsers = users;
        tbody.innerHTML = users.map((user) => `
            <tr>
                <td>${escapeHtml(user.fullName)}</td>
                <td>${escapeHtml(user.email)}</td>
                <td><span class="badge text-bg-primary">${escapeHtml(user.role)}</span></td>
                <td>${user.enabled ? 'Enabled' : 'Disabled'}</td>
                <td class="text-end">
                    <button type="button" class="btn btn-outline-primary btn-sm"
                            onclick="editUser(${user.id})">
                        Edit
                    </button>
                </td>
            </tr>`).join('');
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-danger">${escapeHtml(error.message)}</td></tr>`;
    }
}

async function saveUser(event) {
    event.preventDefault();
    const payload = {
        fullName: document.getElementById('userFullName').value.trim(),
        email: document.getElementById('userEmail').value.trim(),
        password: document.getElementById('userPassword').value,
        role: document.getElementById('userRole').value,
        enabled: document.getElementById('userEnabled').checked
    };
    const url = editingId ? `${USERS_API}/${editingId}` : USERS_API;
    const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        alert(error.message || 'Could not save user.');
        return;
    }
    resetUserForm();
    await loadUsers();
}

function editUser(id) {
    const user = allUsers.find((item) => item.id === id);
    if (!user) return;
    editingId = id;
    document.getElementById('userFullName').value = user.fullName;
    document.getElementById('userEmail').value = user.email;
    document.getElementById('userPassword').value = '';
    document.getElementById('userRole').value = user.role;
    document.getElementById('userEnabled').checked = user.enabled;
    document.getElementById('userSubmitBtn').textContent = 'Update User';
}

function resetUserForm() {
    editingId = null;
    document.getElementById('userForm').reset();
    document.getElementById('userEnabled').checked = true;
    document.getElementById('userSubmitBtn').textContent = 'Create User';
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}
