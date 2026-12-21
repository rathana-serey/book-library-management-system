const BORROWINGS_API = '/api/borrowings';
const PAGE_SIZE = 6;

let allBorrowings = [];
let currentPage = 1;
let currentSort = 'default';
let dueDateModalInstance = null;
let returnTargetId = null;

document.addEventListener('DOMContentLoaded', async () => {
    dueDateModalInstance = new bootstrap.Modal(document.getElementById('dueDateModal'));
    bindEvents();
    showFlashMessage();
    await Promise.all([loadBorrowings(), loadBorrowingRequests()]);
});

function bindEvents() {
    document.getElementById('dueDateForm').addEventListener('submit', handleDueDateSubmit);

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
        sortBorrowings();
    });

    searchInput.addEventListener('input', updateClearButton);

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        statusFilter.value = '';
        sortSelect.value = 'default';
        currentSort = 'default';
        updateClearButton();
        currentPage = 1;
        loadBorrowings();
    });
}

function updateClearButton() {
    const hasSearch = document.getElementById('searchInput').value.trim().length > 0;
    const hasStatus = document.getElementById('statusFilter').value !== '';
    const hasSort = document.getElementById('sortSelect').value !== 'default';
    document.getElementById('clearFilterBtn').classList.toggle('d-none', !hasSearch && !hasStatus && !hasSort);
}

function showFlashMessage() {
    const msg = sessionStorage.getItem('borrowingFlashMessage');
    if (msg) {
        sessionStorage.removeItem('borrowingFlashMessage');
        showPageAlert(msg, 'success');
    }
}

async function loadBorrowingRequests() {
    const role = window.LibAuth?.getSession()?.role?.toUpperCase();
    const head = document.getElementById('borrowingRequestsHead');
    const body = document.getElementById('borrowingRequestsBody');
    if (!head || !body) return;
    const isMember = role === 'MEMBER';
    document.getElementById('borrowingRequestsTitle').textContent = isMember ? 'My Borrowing Requests' : 'Pending Borrowing Requests';
    document.getElementById('borrowingRequestsSubtitle').textContent = isMember
        ? 'Track requests submitted for librarian review.'
        : (role === 'LIBRARIAN' ? 'Approve or reject requests. Approval creates the borrowing record.' : 'Pending requests are available for review by a librarian.');
    document.getElementById('pendingRequestCount').classList.toggle('d-none', isMember);
    head.innerHTML = isMember
        ? '<tr><th>Book</th><th>Requested Due Date</th><th>Requested At</th><th>Status</th><th>Borrowing</th></tr>'
        : '<tr><th>Member</th><th>Book</th><th>Requested Due Date</th><th>Requested At</th><th>Status</th><th class="text-end">Actions</th></tr>';
    body.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">Loading requests...</td></tr>';
    try {
        const response = await fetch(isMember ? `${BORROWINGS_API}/requests/me` : `${BORROWINGS_API}/requests`);
        if (!response.ok) throw new Error(await window.LibListUi.getApiErrorMessage(response, 'Could not load borrowing requests.'));
        const requests = await response.json();
        if (!isMember) document.getElementById('pendingRequestCount').textContent = `${requests.length} pending`;
        if (!requests.length) {
            body.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted">${isMember ? 'You have not submitted any borrowing requests.' : 'There are no pending borrowing requests.'}</td></tr>`;
            return;
        }
        body.innerHTML = requests.map((request) => isMember
            ? `<tr><td class="fw-semibold">${escapeHtml(request.bookTitle)}</td><td>${formatDate(request.requestedDueDate)}</td><td>${formatDateTime(request.requestedAt)}</td><td>${renderRequestStatus(request.status)}</td><td>${escapeHtml(request.approvedBorrowingCode || '—')}</td></tr>`
            : `<tr><td><div class="fw-semibold">${escapeHtml(request.memberName)}</div><div class="small text-muted">${escapeHtml(request.memberCode)}</div></td><td>${escapeHtml(request.bookTitle)}</td><td>${formatDate(request.requestedDueDate)}</td><td>${formatDateTime(request.requestedAt)}</td><td>${renderRequestStatus(request.status)}</td><td class="text-end text-nowrap">${role === 'LIBRARIAN' ? `<button class="btn btn-sm btn-success" onclick="reviewBorrowingRequest(${request.id}, 'approve')">Approve</button> <button class="btn btn-sm btn-outline-danger" onclick="reviewBorrowingRequest(${request.id}, 'reject')">Reject</button>` : '<span class="small text-muted">Librarian review required</span>'}</td></tr>`
        ).join('');
    } catch (error) {
        body.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-danger">${escapeHtml(window.LibListUi.getUserErrorMessage(error, 'Could not load borrowing requests.'))}</td></tr>`;
    }
}

function renderRequestStatus(status) {
    const styles = { PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger' };
    return `<span class="badge text-bg-${styles[status] || 'secondary'}">${escapeHtml(status)}</span>`;
}

async function reviewBorrowingRequest(id, action) {
    const approve = action === 'approve';
    const confirmed = await window.LibConfirm.confirm({
        title: approve ? 'Approve borrowing request' : 'Reject borrowing request',
        message: approve ? 'This will create a borrowing record and reserve one available copy.' : 'The member request will be marked as rejected.',
        confirmLabel: approve ? 'Approve request' : 'Reject request',
        confirmClass: approve ? 'btn-success' : 'btn-danger'
    });
    if (!confirmed) return;
    try {
        const response = await fetch(`${BORROWINGS_API}/requests/${id}/${action}`, { method: 'POST' });
        if (!response.ok) throw new Error(await window.LibListUi.getApiErrorMessage(response, `Could not ${action} request.`));
        showPageAlert(approve ? 'Request approved and borrowing created.' : 'Request rejected.', 'success');
        await Promise.all([loadBorrowings(), loadBorrowingRequests()]);
    } catch (error) {
        showPageAlert(window.LibListUi.getUserErrorMessage(error, `Could not ${action} request.`), 'danger');
    }
}

function formatDateTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

async function applyFilters() {
    const keyword = document.getElementById('searchInput').value.trim();
    const status = document.getElementById('statusFilter').value;
    updateClearButton();
    await loadBorrowings(keyword, status);
}

async function loadBorrowings(keyword = '', status = '') {
    window.LibListUi.loading('borrowingTableBody', 9, 'Loading borrowings...');
    renderPagination(0);
    window.LibListUi.clearPageError();
    const role = window.LibAuth?.getSession()?.role?.toUpperCase();
    let url = role === 'MEMBER' ? `${BORROWINGS_API}/me` : BORROWINGS_API;
    if (role !== 'MEMBER' && status) {
        url = `${BORROWINGS_API}/status/${encodeURIComponent(status)}`;
    } else if (role !== 'MEMBER' && keyword) {
        url = `${BORROWINGS_API}/search?keyword=${encodeURIComponent(keyword)}`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(await window.LibListUi.getApiErrorMessage(response, 'Could not load borrowings.'));
        }

        let borrowings = await response.json();
        if (role === 'MEMBER') {
            if (status) {
                borrowings = borrowings.filter((b) => b.status === status);
            }
            if (keyword) {
                const q = keyword.toLowerCase();
                borrowings = borrowings.filter((b) =>
                    (b.borrowingCode && b.borrowingCode.toLowerCase().includes(q)) ||
                    (b.memberName && b.memberName.toLowerCase().includes(q)) ||
                    (b.memberCode && b.memberCode.toLowerCase().includes(q)) ||
                    (b.bookTitle && b.bookTitle.toLowerCase().includes(q))
                );
            }
        }
        if (status && keyword) {
            const q = keyword.toLowerCase();
            borrowings = borrowings.filter((b) =>
                (b.borrowingCode && b.borrowingCode.toLowerCase().includes(q)) ||
                (b.memberName && b.memberName.toLowerCase().includes(q)) ||
                (b.memberCode && b.memberCode.toLowerCase().includes(q)) ||
                (b.bookTitle && b.bookTitle.toLowerCase().includes(q))
            );
        }

        allBorrowings = sortBorrowingsArray(borrowings);
        renderTable();
    } catch (error) {
        allBorrowings = [];
        const message = window.LibListUi.getUserErrorMessage(error, 'Could not load borrowings.');
        window.LibListUi.error('borrowingTableBody', 9, message);
        renderPagination(0);
        showPageAlert(message, 'danger');
    }
}

function sortBorrowingsArray(borrowings) {
    return window.LibListUi.sort(borrowings, currentSort, {
        dueSoon: { value: (item) => item.dueDate || '' },
        dueLate: { value: (item) => item.dueDate || '', direction: 'desc' },
        recent: { value: (item) => item.borrowingDate || '', direction: 'desc' },
        oldest: { value: (item) => item.borrowingDate || '' }
    });
}

function sortBorrowings() {
    allBorrowings = sortBorrowingsArray(allBorrowings);
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('borrowingTableBody');
    const total = allBorrowings.length;

    if (total === 0) {
        const hasFilters = document.getElementById('searchInput').value.trim()
            || document.getElementById('statusFilter').value;
        const role = window.LibAuth?.getSession()?.role?.toUpperCase();
        const emptyMessage = hasFilters
            ? 'No borrowings match your search. Try changing or clearing your filters.'
            : (role === 'MEMBER'
                ? 'You do not have any borrowing records yet.'
                : 'No borrowing records are available yet. Click New Borrowing to create one.');
        window.LibListUi.empty('borrowingTableBody', 9, emptyMessage);
        renderPagination(0);
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const pageItems = allBorrowings.slice(startIndex, startIndex + PAGE_SIZE);

    tbody.innerHTML = pageItems.map((item, index) => {
        const canUpdateDueDate = item.status === 'BORROWED' || item.status === 'OVERDUE';
        const canReturn = item.status === 'BORROWED' || item.status === 'OVERDUE';
        const role = window.LibAuth?.getSession()?.role?.toUpperCase();
        const canManage = role === 'ADMIN' || role === 'LIBRARIAN';
        return `
            <tr>
                <td class="text-muted">${startIndex + index + 1}</td>
                <td class="fw-medium">${escapeHtml(item.borrowingCode)}</td>
                <td>
                    <div class="fw-semibold">${escapeHtml(item.memberName)}</div>
                    <div class="small text-muted">${escapeHtml(item.memberCode)}</div>
                </td>
                <td>${escapeHtml(item.bookTitle)}</td>
                <td class="text-muted">${formatDate(item.borrowingDate)}</td>
                <td class="text-muted">${formatDate(item.dueDate)}</td>
                <td class="text-muted">${item.returnDate ? formatDate(item.returnDate) : '—'}</td>
                <td class="text-center">${renderStatusBadge(item.status)}</td>
                <td class="text-end text-nowrap">
                    <div class="d-inline-flex align-items-center gap-1">
                        <a href="/borrowings/${item.id}"
                           class="btn btn-outline-secondary btn-sm lib-action-btn"
                           title="View Details">
                            <i class="bi bi-eye"></i>
                        </a>
                        ${canManage ? `<button type="button"
                                class="btn btn-outline-primary btn-sm lib-action-btn"
                                title="${canUpdateDueDate ? 'Update Due Date' : 'Returned borrowings cannot update due date'}"
                                ${canUpdateDueDate ? '' : 'disabled'}
                                onclick="openDueDateModal(${item.id})">
                            <i class="bi bi-calendar-event"></i>
                        </button>` : ''}
                        ${canManage && canReturn ? `
                        <button type="button"
                                class="btn btn-outline-success btn-sm lib-action-btn"
                                title="Return Book"
                                onclick="openReturnModal(${item.id})">
                            <i class="bi bi-box-arrow-in-left"></i>
                        </button>` : ''}
                    </div>
                </td>
            </tr>`;
    }).join('');

    renderPagination(total);
}

function renderStatusBadge(status) {
    if (status === 'RETURNED') {
        return `<span class="lib-stock-badge lib-stock-ok">Returned</span>`;
    }
    if (status === 'OVERDUE') {
        return `<span class="lib-stock-badge lib-stock-empty">Overdue</span>`;
    }
    return `<span class="lib-stock-badge lib-status-borrowed">Borrowed</span>`;
}

function renderPagination(total) {
    const summaryEl = document.getElementById('paginationSummary');
    const listEl = document.getElementById('paginationList');

    if (total === 0) {
        summaryEl.textContent = 'Showing 0 borrowings';
        listEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, total);
    summaryEl.textContent = `Showing ${start} to ${end} of ${total} borrowings`;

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
    const totalPages = Math.ceil(allBorrowings.length / PAGE_SIZE);
    if (page < 1 || page > totalPages) {
        return;
    }
    currentPage = page;
    renderTable();
}

function openDueDateModal(id) {
    const item = allBorrowings.find((b) => b.id === id);
    if (!item) {
        return;
    }

    const dateInput = document.getElementById('newDueDateInput');
    dateInput.classList.remove('is-invalid');
    dateInput.min = getTomorrowDateString();
    dateInput.value = item.dueDate || getTomorrowDateString();

    document.getElementById('modalBorrowingId').value = item.id;
    document.getElementById('modalBorrowingCode').textContent = item.borrowingCode;
    document.getElementById('modalBookTitle').textContent = item.bookTitle;
    document.getElementById('modalCurrentDueDate').textContent = formatDate(item.dueDate);

    const modalAlert = document.getElementById('modalErrorAlert');
    modalAlert.classList.add('d-none');
    modalAlert.textContent = '';

    dueDateModalInstance.show();
}

async function handleDueDateSubmit(event) {
    event.preventDefault();

    const id = document.getElementById('modalBorrowingId').value;
    const dateInput = document.getElementById('newDueDateInput');
    const dueDate = dateInput.value;
    dateInput.classList.remove('is-invalid');

    if (!dueDate || dueDate < getTomorrowDateString()) {
        dateInput.classList.add('is-invalid');
        return;
    }

    const saveBtn = document.getElementById('saveDueDateBtn');
    saveBtn.disabled = true;

    try {
        const response = await fetch(`${BORROWINGS_API}/${id}/due-date`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dueDate })
        });

        if (!response.ok) {
            const modalAlert = document.getElementById('modalErrorAlert');
            modalAlert.textContent = await window.LibListUi.getApiErrorMessage(response, 'Could not update due date.');
            modalAlert.classList.remove('d-none');
            return;
        }

        dueDateModalInstance.hide();
        showPageAlert('Due date updated successfully.', 'success');
        await applyFilters();
    } catch (error) {
        const modalAlert = document.getElementById('modalErrorAlert');
        modalAlert.textContent = 'Network error. Please make sure the server is running.';
        modalAlert.classList.remove('d-none');
    } finally {
        saveBtn.disabled = false;
    }
}

async function openReturnModal(id) {
    const item = allBorrowings.find((b) => b.id === id);
    if (!item) return;

    returnTargetId = item.id;
    const confirmed = await window.LibConfirm.confirm({
        title: 'Confirm Book Return',
        message: `Return "${item.bookTitle}" for ${item.memberName}?`,
        confirmLabel: 'Confirm Return',
        confirmClass: 'btn-success'
    });
    if (!confirmed) return;

    await handleConfirmReturn();
}

async function handleConfirmReturn() {
    if (!returnTargetId) return;

    try {
        const response = await fetch(`/api/returns/${returnTargetId}`, {
            method: 'POST'
        });

        if (!response.ok) {
            throw new Error(await window.LibListUi.getApiErrorMessage(response, 'Could not return book.'));
        }

        showPageAlert('Book returned successfully.', 'success');
        await applyFilters();
    } catch (error) {
        showPageAlert(window.LibListUi.getUserErrorMessage(error, 'Could not return book.'), 'danger');
    } finally {
        returnTargetId = null;
    }
}

function getTomorrowDateString() {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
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
    if (!value) return '—';
    const date = new Date(value + 'T00:00:00');
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}
