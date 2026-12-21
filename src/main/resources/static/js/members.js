const MEMBERS_API = '/api/members';
const PAGE_SIZE = 6;

let allMembers = [];
let currentPage = 1;
let currentSort = 'default';
let deleteTargetId = null;
let deleteModalInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
    deleteModalInstance = new bootstrap.Modal(document.getElementById('deleteMemberModal'));
    bindEvents();
    showFlashMessage();
    await loadMembers();
});

function bindEvents() {
    document.getElementById('confirmDeleteMemberBtn').addEventListener('click', handleConfirmDelete);

    const searchInput = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const sortSelect = document.getElementById('sortSelect');
    const clearBtn = document.getElementById('clearFilterBtn');

    document.getElementById('filterForm').addEventListener('submit', (event) => {
        event.preventDefault();
        currentPage = 1;
        applyFilters();
    });

    statusFilter.addEventListener('change', () => {
        currentPage = 1;
        updateClearButton();
        applyFilters();
    });

    sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        currentPage = 1;
        updateClearButton();
        sortMembers();
    });

    searchInput.addEventListener('input', updateClearButton);

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        statusFilter.value = '';
        sortSelect.value = 'default';
        currentSort = 'default';
        updateClearButton();
        currentPage = 1;
        loadMembers();
    });
}

function updateClearButton() {
    const hasSearch = document.getElementById('searchInput').value.trim().length > 0;
    const hasStatus = document.getElementById('statusFilter').value !== '';
    const hasSort = document.getElementById('sortSelect').value !== 'default';
    document.getElementById('clearFilterBtn').classList.toggle('d-none', !hasSearch && !hasStatus && !hasSort);
}

function showFlashMessage() {
    const msg = sessionStorage.getItem('memberFlashMessage');
    if (msg) {
        sessionStorage.removeItem('memberFlashMessage');
        showPageAlert(msg, 'success');
    }
}

async function applyFilters() {
    const keyword = document.getElementById('searchInput').value.trim();
    const status = document.getElementById('statusFilter').value;
    updateClearButton();
    await loadMembers(keyword, status);
}

async function loadMembers(keyword = '', status = '') {
    window.LibListUi.loading('memberTableBody', 8, 'Loading members...');
    renderPagination(0);
    window.LibListUi.clearPageError();
    const url = keyword
        ? `${MEMBERS_API}/search?keyword=${encodeURIComponent(keyword)}`
        : MEMBERS_API;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(await window.LibListUi.getApiErrorMessage(response, 'Could not load members.'));
        }

        let members = await response.json();
        if (status) {
            members = members.filter((m) => m.status === status);
        }

        allMembers = sortMembersArray(members);
        renderTable();
    } catch (error) {
        allMembers = [];
        const message = window.LibListUi.getUserErrorMessage(error, 'Could not load members.');
        window.LibListUi.error('memberTableBody', 8, message);
        renderPagination(0);
        showPageAlert(message, 'danger');
    }
}

function sortMembersArray(members) {
    return window.LibListUi.sort(members, currentSort, {
        nameAsc: { value: (member) => member.fullName || '' },
        nameDesc: { value: (member) => member.fullName || '', direction: 'desc' },
        newest: { value: (member) => member.membershipDate || '', direction: 'desc' },
        oldest: { value: (member) => member.membershipDate || '' }
    });
}

function sortMembers() {
    allMembers = sortMembersArray(allMembers);
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('memberTableBody');
    const total = allMembers.length;

    if (total === 0) {
        const hasFilters = document.getElementById('searchInput').value.trim()
            || document.getElementById('statusFilter').value;
        const emptyMessage = hasFilters
            ? 'No members match your search. Try changing or clearing your filters.'
            : 'No members are registered yet. Click Add Member to create one.';
        window.LibListUi.empty('memberTableBody', 8, emptyMessage);
        renderPagination(0);
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const pageItems = allMembers.slice(startIndex, startIndex + PAGE_SIZE);
    const role = window.LibAuth?.getSession()?.role?.toUpperCase();
    const canDelete = role === 'ADMIN';

    tbody.innerHTML = pageItems.map((member, index) => `
        <tr>
            <td class="text-muted">${startIndex + index + 1}</td>
            <td class="fw-medium">${escapeHtml(member.memberCode)}</td>
            <td class="fw-semibold">${escapeHtml(member.fullName)}</td>
            <td class="text-muted">${escapeHtml(member.email)}</td>
            <td class="text-muted">${member.phone ? escapeHtml(member.phone) : '—'}</td>
            <td class="text-center">${renderStatusBadge(member.status)}</td>
            <td class="text-muted">${formatDate(member.membershipDate)}</td>
            <td class="text-end text-nowrap">
                <div class="d-inline-flex align-items-center gap-1">
                    <a href="/members/${member.id}"
                       class="btn btn-outline-secondary btn-sm lib-action-btn"
                       title="View Details">
                        <i class="bi bi-eye"></i>
                    </a>
                    <a href="/members/${member.id}/edit"
                       class="btn btn-outline-primary btn-sm lib-action-btn"
                       title="Edit">
                        <i class="bi bi-pencil"></i>
                    </a>
                    ${canDelete ? `<button type="button"
                            class="btn btn-outline-danger btn-sm lib-action-btn"
                            title="Delete"
                            onclick="openDeleteModal(${member.id}, '${escapeJs(member.fullName)}')">
                        <i class="bi bi-trash"></i>
                    </button>` : ''}
                </div>
            </td>
        </tr>
    `).join('');

    renderPagination(total);
}

function renderStatusBadge(status) {
    if (status === 'SUSPENDED') {
        return `<span class="lib-stock-badge lib-status-suspended">Suspended</span>`;
    }
    if (status === 'INACTIVE') {
        return `<span class="lib-stock-badge lib-status-inactive">Inactive</span>`;
    }
    return `<span class="lib-stock-badge lib-stock-ok">Active</span>`;
}

function renderPagination(total) {
    const summaryEl = document.getElementById('paginationSummary');
    const listEl = document.getElementById('paginationList');

    if (total === 0) {
        summaryEl.textContent = 'Showing 0 members';
        listEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, total);
    summaryEl.textContent = `Showing ${start} to ${end} of ${total} members`;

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
    const totalPages = Math.ceil(allMembers.length / PAGE_SIZE);
    if (page < 1 || page > totalPages) {
        return;
    }
    currentPage = page;
    renderTable();
}

function openDeleteModal(id, fullName) {
    deleteTargetId = id;
    document.getElementById('deleteMemberName').textContent = fullName;
    deleteModalInstance.show();
}

async function handleConfirmDelete() {
    if (!deleteTargetId) {
        return;
    }

    const confirmBtn = document.getElementById('confirmDeleteMemberBtn');
    confirmBtn.disabled = true;

    try {
        const response = await fetch(`${MEMBERS_API}/${deleteTargetId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error(await window.LibListUi.getApiErrorMessage(response, 'Could not delete this member.'));
        }

        deleteModalInstance.hide();
        showPageAlert('Member deleted successfully.', 'success');
        await applyFilters();
    } catch (error) {
        deleteModalInstance.hide();
        showPageAlert(window.LibListUi.getUserErrorMessage(error, 'Could not delete this member.'), 'danger');
    } finally {
        confirmBtn.disabled = false;
        deleteTargetId = null;
    }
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

function formatDate(value) {
    if (!value) {
        return '—';
    }
    const date = new Date(value + 'T00:00:00');
    if (Number.isNaN(date.getTime())) {
        return value;
    }
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}

function escapeJs(text) {
    return String(text ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
