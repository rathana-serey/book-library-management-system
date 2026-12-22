const BORROWINGS_API = '/api/borrowings';

let currentBorrowing = null;
let dueDateModalInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
    dueDateModalInstance = new bootstrap.Modal(document.getElementById('dueDateModal'));
    const openDueDateBtn = document.getElementById('openDueDateBtn');
    const openReturnBtn = document.getElementById('openReturnBtn');
    if (openDueDateBtn) openDueDateBtn.addEventListener('click', openDueDateModal);
    if (openReturnBtn) openReturnBtn.addEventListener('click', openReturnModal);
    document.getElementById('dueDateForm').addEventListener('submit', handleDueDateSubmit);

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
        if (openBtn) openBtn.classList.toggle('d-none', !canManage || currentBorrowing.status !== 'BORROWED');

        const returnBtn = document.getElementById('openReturnBtn');
        const canReturn = currentBorrowing.status === 'BORROWED' || currentBorrowing.status === 'OVERDUE';
        if (returnBtn) returnBtn.classList.toggle('d-none', !canManage || !canReturn);

        const [book, member] = await Promise.all([
            fetch(`/api/books/${currentBorrowing.bookId}`).then((r) =>
                r.ok ? r.json() : null
            ),
            fetch(role === 'MEMBER'
                ? '/api/members/me'
                : `/api/members/${currentBorrowing.memberId}`
            ).then((r) => r.ok ? r.json() : null)
        ]);

        const status = getDisplayStatus(currentBorrowing);
        const statusInfo = getBorrowingStatusInfo(status);
        const daysRemaining = getDaysRemaining(currentBorrowing.dueDate);
        const dueNote = getDueNote(currentBorrowing, status, daysRemaining);
        const fineInfo = getOverdueFineInfoHtml(currentBorrowing, status, daysRemaining);
        const coverHtml = book?.coverImageUrl
            ? `<img src="${escapeHtml(book.coverImageUrl)}" alt="${escapeHtml(book.title)}"
                    class="lib-borrowing-detail-cover"
                    onerror="this.outerHTML='<span class=\\'lib-borrowing-detail-cover-placeholder\\'><i class=\\'bi bi-book\\'></i></span>'">`
            : `<span class="lib-borrowing-detail-cover-placeholder"><i class="bi bi-book"></i></span>`;

        card.innerHTML = `
            <section class="lib-borrowing-detail-hero mb-4">
                <div class="lib-borrowing-detail-cover-wrap">${coverHtml}</div>
                <div class="lib-borrowing-detail-main">
                    <h2 class="lib-borrowing-detail-title">${escapeHtml(book?.title || currentBorrowing.bookTitle)}</h2>
                    <div class="lib-borrowing-detail-meta">
                        <div><i class="bi bi-person-fill"></i><strong>Author:</strong> ${escapeHtml(book?.author || '—')}</div>
                        <div><i class="bi bi-upc-scan"></i><strong>ISBN:</strong> ${escapeHtml(book?.isbn || '—')}</div>
                        <div><i class="bi bi-tag-fill"></i><strong>Category:</strong> ${escapeHtml(book?.categoryName || '—')}</div>
                        <div><i class="bi bi-calendar3"></i><strong>Borrowing Date:</strong> ${formatDate(currentBorrowing.borrowingDate)}</div>
                        <div><i class="bi bi-calendar-check"></i><strong>Due Date:</strong> ${formatDate(currentBorrowing.dueDate)}
                            ${daysRemaining !== null && status !== 'RETURNED'
                                ? `<span class="${daysRemaining < 0 ? 'text-danger' : 'text-primary'} ms-1">(${daysRemaining < 0 ? `${Math.abs(daysRemaining)} day(s) overdue` : `${daysRemaining} day(s) left`})</span>`
                                : ''}
                        </div>
                    </div>
                </div>
                <div class="lib-borrowing-detail-status">
                    <span class="lib-borrowing-status-label">Status</span>
                    <span class="lib-borrowing-status-badge ${statusInfo.className}">
                        <i class="bi ${statusInfo.icon}"></i>${statusInfo.label}
                    </span>
                    ${canManage && status === 'BORROWED'
                        ? `<button type="button" class="btn lib-borrowing-back-btn mt-2"
                                onclick="openDueDateModal()">
                                <i class="bi bi-calendar-event me-1"></i> Update Due Date
                           </button>`
                        : ''}
                </div>
            </section>

            ${dueNote}

            <div class="row g-4">
                <div class="col-lg-6">
                    <section class="lib-borrowing-detail-card h-100">
                        <header class="lib-borrowing-detail-card-header">
                            <i class="bi bi-book"></i><h3>Book Information</h3>
                        </header>
                        <div class="lib-borrowing-detail-card-body">
                            ${borrowingDetailRow('Title', book?.title || currentBorrowing.bookTitle)}
                            ${borrowingDetailRow('Author', book?.author)}
                            ${borrowingDetailRow('ISBN', book?.isbn)}
                            ${borrowingDetailRow('Category', book?.categoryName)}
                            ${borrowingDetailRow('Publisher', book?.publisher)}
                            ${borrowingDetailRow('Publication Year', book?.publicationYear)}
                        </div>
                    </section>
                </div>
                <div class="col-lg-6">
                    <section class="lib-borrowing-detail-card h-100">
                        <header class="lib-borrowing-detail-card-header">
                            <i class="bi bi-person-fill"></i><h3>Member Information</h3>
                        </header>
                        <div class="lib-borrowing-detail-card-body">
                            ${borrowingDetailRow('Member Code', member?.memberCode || currentBorrowing.memberCode)}
                            ${borrowingDetailRow('Full Name', member?.fullName || currentBorrowing.memberName)}
                            ${borrowingDetailRow('Phone', member?.phone)}
                            ${borrowingDetailRow('Address', member?.address)}
                        </div>
                    </section>
                </div>
            </div>

            ${fineInfo}

            <section class="lib-borrowing-return-card mt-4">
                <div class="lib-borrowing-return-icon"><i class="bi bi-info-lg"></i></div>
                <div class="lib-borrowing-return-copy">
                    <strong>Return Information</strong>
                    <span>Return Date: ${currentBorrowing.returnDate ? formatDate(currentBorrowing.returnDate) : '(Not returned)'}</span>
                </div>
                ${canManage && canReturn
                    ? `<button type="button" class="btn lib-borrowing-return-btn ms-auto"
                            onclick="openReturnModal(${currentBorrowing.id})">
                            <i class="bi bi-box-arrow-in-left me-1"></i> Return Book
                       </button>`
                    : ''}
            </section>
        `;
    } catch (error) {
        card.classList.add('d-none');
        const alertEl = document.getElementById('detailErrorAlert');
        alertEl.textContent = error.message || 'Could not load borrowing details.';
        alertEl.classList.remove('d-none');
    }
}

function getOverdueFineInfoHtml(borrowing, status, daysRemaining) {
    if (status === 'RETURNED') return '';

    const configuredRate = Number(borrowing.fineRatePerDay);
    const fineRatePerDay = Number.isFinite(configuredRate) ? configuredRate : 0.50;
    const overdueDays = daysRemaining !== null && daysRemaining < 0
        ? Math.abs(daysRemaining)
        : 0;
    const estimatedFine = fineRatePerDay * overdueDays;
    const currency = (amount) => `$${amount.toFixed(2)}`;

    return `
        <section class="lib-overdue-fine-card mt-4 ${overdueDays > 0 ? 'is-overdue' : ''}"
                 aria-label="Overdue fine information">
            <h3><i class="bi bi-exclamation-triangle me-2"></i>Overdue Fine Information</h3>
            <div class="lib-overdue-fine-row">
                <span>Fine per day</span>
                <strong>${currency(fineRatePerDay)}</strong>
            </div>
            <div class="lib-overdue-fine-row">
                <span>Overdue days</span>
                <strong>${overdueDays} ${overdueDays === 1 ? 'day' : 'days'}</strong>
            </div>
            <div class="lib-overdue-fine-total">
                <strong>Estimated Fine</strong>
                <strong class="lib-overdue-fine-amount">${currency(estimatedFine)}</strong>
            </div>
            <p class="lib-overdue-fine-note mb-0">
                This is an estimate. The final fine is recorded when the book is returned.
            </p>
        </section>`;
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
    } catch (error) {
        const modalAlert = document.getElementById('modalErrorAlert');
        modalAlert.textContent = 'Network error. Please make sure the server is running.';
        modalAlert.classList.remove('d-none');
    } finally {
        saveBtn.disabled = false;
    }
}

async function openReturnModal() {
    if (!currentBorrowing) return;

    const confirmed = await window.LibConfirm.confirm({
        title: 'Confirm Book Return',
        message: `Return "${currentBorrowing.bookTitle}" for ${currentBorrowing.memberName}?`,
        confirmLabel: 'Confirm Return',
        confirmClass: 'btn-success'
    });
    if (!confirmed) return;

    await handleConfirmReturn();
}

async function handleConfirmReturn() {
    if (!currentBorrowing) return;

    try {
        const response = await fetch(`/api/returns/${currentBorrowing.id}`, {
            method: 'POST'
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Could not return book.');
        }

        showPageAlert('Book returned successfully.', 'success');
        await loadBorrowingDetail();
    } catch (error) {
        showPageAlert(error.message || 'Could not return book.', 'danger');
    } finally {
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

function borrowingDetailRow(label, value) {
    return `
        <div class="lib-borrowing-detail-row">
            <span>${escapeHtml(label)}:</span>
            <strong>${escapeHtml(value ?? '—')}</strong>
        </div>`;
}

function getDisplayStatus(borrowing) {
    if (borrowing.status === 'RETURNED') return 'RETURNED';
    if (borrowing.status === 'OVERDUE' || (
        borrowing.status === 'BORROWED'
        && borrowing.dueDate
        && borrowing.dueDate < getTodayDateString()
    )) {
        return 'OVERDUE';
    }
    return 'BORROWED';
}

function getBorrowingStatusInfo(status) {
    if (status === 'RETURNED') {
        return {
            label: 'Returned',
            className: 'lib-borrowing-status-returned',
            icon: 'bi-check-circle-fill'
        };
    }
    if (status === 'OVERDUE') {
        return {
            label: 'Overdue',
            className: 'lib-borrowing-status-overdue',
            icon: 'bi-exclamation-circle-fill'
        };
    }
    return {
        label: 'Borrowed',
        className: 'lib-borrowing-status-borrowed',
        icon: 'bi-check-circle-fill'
    };
}

function getDaysRemaining(dueDate) {
    if (!dueDate) return null;
    const today = new Date(getTodayDateString() + 'T00:00:00');
    const due = new Date(dueDate + 'T00:00:00');
    if (Number.isNaN(today.getTime()) || Number.isNaN(due.getTime())) return null;
    return Math.round((due - today) / 86400000);
}

function getTodayDateString() {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getDueNote(borrowing, status, daysRemaining) {
    if (status === 'RETURNED') {
        return `
            <section class="lib-borrowing-note-card mb-4">
                <div class="lib-borrowing-note-icon lib-borrowing-note-ok">
                    <i class="bi bi-check-lg"></i>
                </div>
                <div><strong>This book has been returned.</strong><span>${formatDate(borrowing.returnDate)}</span></div>
            </section>`;
    }
    if (status === 'OVERDUE') {
        return `
            <section class="lib-borrowing-note-card lib-borrowing-note-danger mb-4">
                <div class="lib-borrowing-note-icon lib-borrowing-note-error">
                    <i class="bi bi-exclamation-circle-fill"></i>
                </div>
                <div><strong>This book is overdue.</strong><span>Please return it at the library front desk.</span></div>
            </section>`;
    }
    return `
        <section class="lib-borrowing-note-card mb-4">
            <div class="lib-borrowing-note-icon">
                <i class="bi bi-info-lg"></i>
            </div>
            <div><strong>Please return this book before the due date.</strong>
                <span>${daysRemaining !== null ? `${daysRemaining} day(s) remaining.` : 'Check the due date above.'}</span>
            </div>
        </section>`;
}
