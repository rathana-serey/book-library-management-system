const BORROWINGS_API = '/api/borrowings';

let currentBorrowing = null;
let dueDateModalInstance = null;
let returnModalInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
    dueDateModalInstance = new bootstrap.Modal(document.getElementById('dueDateModal'));
    returnModalInstance = new bootstrap.Modal(document.getElementById('returnBookModal'));

    document.getElementById('openDueDateBtn').addEventListener('click', openDueDateModal);
    document.getElementById('dueDateForm').addEventListener('submit', handleDueDateSubmit);
    document.getElementById('openReturnBtn').addEventListener('click', openReturnModal);
    document.getElementById('confirmReturnBtn').addEventListener('click', handleConfirmReturn);

    await loadBorrowingDetail();
});

async function loadBorrowingDetail() {
    const card = document.getElementById('borrowingDetailCard');
    const borrowingId = card.getAttribute('data-borrowing-id');

    try {
        const response = await fetch(`${BORROWINGS_API}/${borrowingId}`);
        if (!response.ok) {
            throw new Error('Borrowing record not found.');
        }

        currentBorrowing = await response.json();
        const role = window.LibAuth?.getSession()?.role?.toUpperCase();
        const canManage = role === 'ADMIN' || role === 'LIBRARIAN';

        const openBtn = document.getElementById('openDueDateBtn');
        openBtn.classList.toggle('d-none', !canManage || currentBorrowing.status !== 'BORROWED');

        const returnBtn = document.getElementById('openReturnBtn');
        const canReturn = currentBorrowing.status === 'BORROWED' || currentBorrowing.status === 'OVERDUE';
        returnBtn.classList.toggle('d-none', !canManage || !canReturn);

        const badgeClass = currentBorrowing.status === 'RETURNED'
            ? 'lib-stock-ok'
            : currentBorrowing.status === 'OVERDUE'
                ? 'lib-stock-empty'
                : 'lib-status-borrowed';

        card.innerHTML = `
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 mb-4 border-bottom lib-panel-border">
                <div class="d-flex align-items-center gap-3">
                    <div class="lib-page-icon" aria-hidden="true">
                        <i class="bi bi-journal-check"></i>
                    </div>
                    <div>
                        <h2 class="h4 fw-bold mb-0">${escapeHtml(currentBorrowing.borrowingCode)}</h2>
                        <div class="small text-muted">${escapeHtml(currentBorrowing.bookTitle)}</div>
                    </div>
                </div>
                <span class="lib-stock-badge ${badgeClass}">${escapeHtml(currentBorrowing.status)}</span>
            </div>

            <div class="row g-4">
                <div class="col-md-6">
                    <div class="lib-detail-label">Member</div>
                    <div class="lib-detail-value">
                        <a href="/members/${currentBorrowing.memberId}" class="text-decoration-none">
                            ${escapeHtml(currentBorrowing.memberName)}
                        </a>
                        <div class="small text-muted">${escapeHtml(currentBorrowing.memberCode)}</div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Book</div>
                    <div class="lib-detail-value">
                        <a href="/books/${currentBorrowing.bookId}" class="text-decoration-none">
                            ${escapeHtml(currentBorrowing.bookTitle)}
                        </a>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="lib-detail-label">Borrowing Date</div>
                    <div class="lib-detail-value">${formatDate(currentBorrowing.borrowingDate)}</div>
                </div>
                <div class="col-md-4">
                    <div class="lib-detail-label">Due Date</div>
                    <div class="lib-detail-value">${formatDate(currentBorrowing.dueDate)}</div>
                </div>
                <div class="col-md-4">
                    <div class="lib-detail-label">Return Date</div>
                    <div class="lib-detail-value">${currentBorrowing.returnDate ? formatDate(currentBorrowing.returnDate) : '—'}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Created At</div>
                    <div class="lib-detail-value text-muted">${formatDateTime(currentBorrowing.createdAt)}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Last Updated</div>
                    <div class="lib-detail-value text-muted">${formatDateTime(currentBorrowing.updatedAt)}</div>
                </div>
            </div>
        `;
    } catch (error) {
        card.classList.add('d-none');
        const alertEl = document.getElementById('detailErrorAlert');
        alertEl.textContent = error.message || 'Could not load borrowing details.';
        alertEl.classList.remove('d-none');
    }
}

function openDueDateModal() {
    if (!currentBorrowing) return;

    const dateInput = document.getElementById('newDueDateInput');
    dateInput.classList.remove('is-invalid');
    dateInput.min = getTomorrowDateString();
    dateInput.value = currentBorrowing.dueDate || getTomorrowDateString();

    document.getElementById('modalBorrowingCode').textContent = currentBorrowing.borrowingCode;
    document.getElementById('modalCurrentDueDate').textContent = formatDate(currentBorrowing.dueDate);

    const modalAlert = document.getElementById('modalErrorAlert');
    modalAlert.classList.add('d-none');
    modalAlert.textContent = '';

    dueDateModalInstance.show();
}

async function handleDueDateSubmit(event) {
    event.preventDefault();
    if (!currentBorrowing) return;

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
        const response = await fetch(`${BORROWINGS_API}/${currentBorrowing.id}/due-date`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dueDate })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const modalAlert = document.getElementById('modalErrorAlert');
            modalAlert.textContent = errorData.message || 'Could not update due date.';
            modalAlert.classList.remove('d-none');
            return;
        }

        dueDateModalInstance.hide();
        showPageAlert('Due date updated successfully.', 'success');
        await loadBorrowingDetail();
    } catch {
        const modalAlert = document.getElementById('modalErrorAlert');
        modalAlert.textContent = 'Network error. Please make sure the server is running.';
        modalAlert.classList.remove('d-none');
    } finally {
        saveBtn.disabled = false;
    }
}

function openReturnModal() {
    if (!currentBorrowing) return;

    document.getElementById('returnBookTitle').textContent = currentBorrowing.bookTitle || '—';
    document.getElementById('returnMemberName').textContent = currentBorrowing.memberName || '—';
    document.getElementById('returnDueDate').textContent = formatDate(currentBorrowing.dueDate);

    const errAlert = document.getElementById('returnModalErrorAlert');
    errAlert.classList.add('d-none');
    errAlert.textContent = '';

    returnModalInstance.show();
}

async function handleConfirmReturn() {
    if (!currentBorrowing) return;

    const confirmBtn = document.getElementById('confirmReturnBtn');
    confirmBtn.disabled = true;

    try {
        const response = await fetch(`/api/returns/${currentBorrowing.id}`, {
            method: 'POST'
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errAlert = document.getElementById('returnModalErrorAlert');
            errAlert.textContent = errorData.message || 'Could not return book.';
            errAlert.classList.remove('d-none');
            return;
        }

        returnModalInstance.hide();
        showPageAlert('Book returned successfully.', 'success');
        await loadBorrowingDetail();
    } catch {
        const errAlert = document.getElementById('returnModalErrorAlert');
        errAlert.textContent = 'Network error. Please make sure the server is running.';
        errAlert.classList.remove('d-none');
    } finally {
        confirmBtn.disabled = false;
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

function formatDateTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}