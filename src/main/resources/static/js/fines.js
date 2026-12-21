const FINES_API = '/api/fines';
const MEMBERS_API = '/api/members';
const PAGE_SIZE = 6;

let allFines = [];
let currentPage = 1;
let currentSort = 'default';
let payTargetId = null;
let payModalInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
    payModalInstance = new bootstrap.Modal(document.getElementById('payFineModal'));
    bindEvents();
    await loadMembersDropdown();
    await loadFines();
});

function bindEvents() {
    document.getElementById('confirmPayFineBtn').addEventListener('click', handleConfirmPay);

    const searchInput = document.getElementById('searchInput');
    const memberFilter = document.getElementById('memberFilter');
    const statusFilter = document.getElementById('statusFilter');
    const sortSelect = document.getElementById('sortSelect');
    const clearBtn = document.getElementById('clearFilterBtn');

    document.getElementById('filterForm').addEventListener('submit', (event) => {
        event.preventDefault();
        currentPage = 1;
        applyFilters();
    });

    memberFilter.addEventListener('change', () => {
        currentPage = 1;
        updateClearButton();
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
        sortFines();
    });

    searchInput.addEventListener('input', updateClearButton);

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        memberFilter.value = '';
        statusFilter.value = '';
        sortSelect.value = 'default';
        currentSort = 'default';
        updateClearButton();
        currentPage = 1;
        loadFines();
    });
}

function updateClearButton() {
    const hasSearch = document.getElementById('searchInput').value.trim().length > 0;
    const hasMember = document.getElementById('memberFilter').value !== '';
    const hasStatus = document.getElementById('statusFilter').value !== '';
    const hasSort = document.getElementById('sortSelect').value !== 'default';
    document.getElementById('clearFilterBtn').classList.toggle('d-none', !hasSearch && !hasMember && !hasStatus && !hasSort);
}

async function loadMembersDropdown() {
    const select = document.getElementById('memberFilter');
    try {
        const response = await fetch(MEMBERS_API);
        if (!response.ok) return;

        const members = await response.json();
        const optionsHtml = members
            .map((m) => `<option value="${m.id}">${escapeHtml(m.memberCode)} — ${escapeHtml(m.fullName)}</option>`)
            .join('');
        select.innerHTML = `<option value="">All Members</option>${optionsHtml}`;
    } catch {
        // Ignore silently if members cannot be fetched
    }
}

async function applyFilters() {
    const keyword = document.getElementById('searchInput').value.trim();
    const memberId = document.getElementById('memberFilter').value;
    const status = document.getElementById('statusFilter').value;
    updateClearButton();
    await loadFines(keyword, memberId, status);
}

async function loadFines(keyword = '', memberId = '', status = '') {
    window.LibListUi.loading('fineTableBody', 8, 'Loading fines...');
    renderPagination(0);
    window.LibListUi.clearPageError();
    const role = window.LibAuth?.getSession()?.role?.toUpperCase();
    let url = role === 'MEMBER' ? `${FINES_API}/me` : FINES_API;
    if (role !== 'MEMBER' && memberId) {
        url = `${FINES_API}/member/${encodeURIComponent(memberId)}`;
    } else if (role !== 'MEMBER' && status) {
        url = `${FINES_API}/status/${encodeURIComponent(status)}`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(await window.LibListUi.getApiErrorMessage(response, 'Could not load fines.'));
        }

        let fines = await response.json();

        if (memberId && status) {
            fines = fines.filter((f) => f.status === status);
        }
        if (keyword) {
            const q = keyword.toLowerCase();
            fines = fines.filter((f) =>
                (f.borrowingCode && f.borrowingCode.toLowerCase().includes(q)) ||
                String(f.id).includes(q)
            );
        }

        allFines = sortFinesArray(fines);
        updateSummaryStats(fines);
        renderTable();
    } catch (error) {
        allFines = [];
        updateSummaryStats([]);
        const message = window.LibListUi.getUserErrorMessage(error, 'Could not load fines.');
        window.LibListUi.error('fineTableBody', 8, message);
        renderPagination(0);
        showPageAlert(message, 'danger');
    }
}

function sortFinesArray(fines) {
    return window.LibListUi.sort(fines, currentSort, {
        newest: { value: (fine) => fine.createdAt || '', direction: 'desc' },
        oldest: { value: (fine) => fine.createdAt || '' },
        amountHigh: { value: (fine) => Number(fine.amount || 0), direction: 'desc' },
        amountLow: { value: (fine) => Number(fine.amount || 0) },
        unpaidFirst: { value: (fine) => fine.status === 'UNPAID' ? 0 : 1 }
    });
}

function sortFines() {
    allFines = sortFinesArray(allFines);
    renderTable();
}

function updateSummaryStats(fines) {
    let unpaidAmount = 0;
    let unpaidCount = 0;
    let paidAmount = 0;
    let paidCount = 0;

    fines.forEach((fine) => {
        const amt = Number(fine.amount || 0);
        if (fine.status === 'PAID') {
            paidAmount += amt;
            paidCount += 1;
        } else {
            unpaidAmount += amt;
            unpaidCount += 1;
        }
    });

    document.getElementById('statTotalCount').textContent = String(fines.length);
    document.getElementById('statUnpaidAmount').textContent = formatCurrency(unpaidAmount);
    document.getElementById('statUnpaidCount').textContent = `${unpaidCount} unpaid`;
    document.getElementById('statPaidAmount').textContent = formatCurrency(paidAmount);
    document.getElementById('statPaidCount').textContent = `${paidCount} paid`;
}

function renderTable() {
    const tbody = document.getElementById('fineTableBody');
    const total = allFines.length;

    if (total === 0) {
        const hasFilters = document.getElementById('searchInput').value.trim()
            || document.getElementById('memberFilter').value
            || document.getElementById('statusFilter').value;
        const emptyMessage = hasFilters
            ? 'No fines match your search. Try changing or clearing your filters.'
            : 'No fines have been recorded yet.';
        window.LibListUi.empty('fineTableBody', 8, emptyMessage);
        renderPagination(0);
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const pageItems = allFines.slice(startIndex, startIndex + PAGE_SIZE);

    tbody.innerHTML = pageItems.map((fine, index) => {
        const isUnpaid = fine.status === 'UNPAID';
        const days = fine.overdueDays ?? 0;
        const role = window.LibAuth?.getSession()?.role?.toUpperCase();
        const canPay = role === 'ADMIN' || role === 'LIBRARIAN';
        return `
            <tr>
                <td class="text-muted">${startIndex + index + 1}</td>
                <td>
                    <a href="/borrowings/${fine.borrowingId}" class="fw-semibold text-decoration-none">
                        ${escapeHtml(fine.borrowingCode)}
                    </a>
                </td>
                <td class="text-center text-muted">${days} ${days === 1 ? 'day' : 'days'}</td>
                <td class="text-end fw-semibold">${formatCurrency(fine.amount)}</td>
                <td class="text-center">${renderStatusBadge(fine.status)}</td>
                <td class="small text-muted">${formatDateTime(fine.createdAt)}</td>
                <td class="small text-muted">${fine.paidAt ? formatDateTime(fine.paidAt) : '—'}</td>
                <td class="text-end text-nowrap">
                    <div class="d-inline-flex align-items-center gap-1">
                        <a href="/fines/${fine.id}"
                           class="btn btn-outline-secondary btn-sm lib-action-btn"
                           title="View Details">
                            <i class="bi bi-eye"></i>
                        </a>
                        ${canPay && isUnpaid ? `
                        <button type="button"
                                class="btn btn-outline-success btn-sm lib-action-btn"
                                title="Mark as Paid"
                                onclick="openPayModal(${fine.id})">
                            <i class="bi bi-check2-circle"></i>
                        </button>` : ''}
                    </div>
                </td>
            </tr>`;
    }).join('');

    renderPagination(total);
}

function renderStatusBadge(status) {
    if (status === 'PAID') {
        return `<span class="lib-stock-badge lib-stock-ok">Paid</span>`;
    }
    return `<span class="lib-stock-badge lib-stock-empty">Unpaid</span>`;
}

function renderPagination(total) {
    const summaryEl = document.getElementById('paginationSummary');
    const listEl = document.getElementById('paginationList');

    if (total === 0) {
        summaryEl.textContent = 'Showing 0 fines';
        listEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, total);
    summaryEl.textContent = `Showing ${start} to ${end} of ${total} fines`;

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
    const totalPages = Math.ceil(allFines.length / PAGE_SIZE);
    if (page < 1 || page > totalPages) return;
    currentPage = page;
    renderTable();
}

function openPayModal(id) {
    const fine = allFines.find((f) => f.id === id);
    if (!fine) return;

    payTargetId = fine.id;
    const days = fine.overdueDays ?? 0;
    document.getElementById('payBorrowingCode').textContent = fine.borrowingCode || '—';
    document.getElementById('payOverdueDays').textContent = `${days} ${days === 1 ? 'day' : 'days'}`;
    document.getElementById('payAmount').textContent = formatCurrency(fine.amount);

    const errAlert = document.getElementById('payModalErrorAlert');
    errAlert.classList.add('d-none');
    errAlert.textContent = '';

    payModalInstance.show();
}

async function handleConfirmPay() {
    if (!payTargetId) return;

    const confirmBtn = document.getElementById('confirmPayFineBtn');
    confirmBtn.disabled = true;

    try {
        const response = await fetch(`${FINES_API}/${payTargetId}/pay`, {
            method: 'PUT'
        });

        if (!response.ok) {
            const errAlert = document.getElementById('payModalErrorAlert');
            errAlert.textContent = await window.LibListUi.getApiErrorMessage(response, 'Could not process fine payment.');
            errAlert.classList.remove('d-none');
            return;
        }

        payModalInstance.hide();
        showPageAlert('Fine marked as paid successfully.', 'success');
        await applyFilters();
    } catch {
        const errAlert = document.getElementById('payModalErrorAlert');
        errAlert.textContent = 'Network error. Please make sure the server is running.';
        errAlert.classList.remove('d-none');
    } finally {
        confirmBtn.disabled = false;
        payTargetId = null;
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

function formatCurrency(value) {
    const num = Number(value ?? 0);
    return Number.isNaN(num)
        ? '$0.00'
        : `$${num.toFixed(2)}`;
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
