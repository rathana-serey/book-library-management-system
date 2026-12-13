const FINES_API = '/api/fines';

let currentFine = null;
let payModalInstance = null;

document.addEventListener('DOMContentLoaded', async () => {
    payModalInstance = new bootstrap.Modal(document.getElementById('payFineModal'));

    document.getElementById('openPayFineBtn').addEventListener('click', openPayModal);
    document.getElementById('confirmPayFineBtn').addEventListener('click', handleConfirmPay);

    await loadFineDetail();
});

async function loadFineDetail() {
    const card = document.getElementById('fineDetailCard');
    const fineId = card.getAttribute('data-fine-id');

    try {
        const response = await fetch(`${FINES_API}/${fineId}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Fine record not found.');
        }

        currentFine = await response.json();

        const payBtn = document.getElementById('openPayFineBtn');
        const role = window.LibAuth?.getSession()?.role?.toUpperCase();
        const canPay = role === 'ADMIN' || role === 'LIBRARIAN';
        payBtn.classList.toggle('d-none', !canPay || currentFine.status !== 'UNPAID');

        const badgeClass = currentFine.status === 'PAID' ? 'lib-stock-ok' : 'lib-stock-empty';
        const days = currentFine.overdueDays ?? 0;

        card.innerHTML = `
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 mb-4 border-bottom lib-panel-border">
                <div class="d-flex align-items-center gap-3">
                    <div class="lib-page-icon" aria-hidden="true">
                        <i class="bi bi-cash-coin"></i>
                    </div>
                    <div>
                        <h2 class="h4 fw-bold mb-0">Fine #${escapeHtml(String(currentFine.id))}</h2>
                        <div class="small text-muted">Borrowing: ${escapeHtml(currentFine.borrowingCode)}</div>
                    </div>
                </div>
                <span class="lib-stock-badge ${badgeClass}">${escapeHtml(currentFine.status)}</span>
            </div>

            <div class="row g-4">
                <div class="col-md-4">
                    <div class="lib-detail-label">Fine Amount</div>
                    <div class="lib-detail-value fs-5 fw-bold">${formatCurrency(currentFine.amount)}</div>
                </div>
                <div class="col-md-4">
                    <div class="lib-detail-label">Overdue Days</div>
                    <div class="lib-detail-value">${days} ${days === 1 ? 'day' : 'days'}</div>
                </div>
                <div class="col-md-4">
                    <div class="lib-detail-label">Borrowing Record</div>
                    <div class="lib-detail-value">
                        <a href="/borrowings/${currentFine.borrowingId}" class="text-decoration-none">
                            ${escapeHtml(currentFine.borrowingCode)}
                        </a>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Created At</div>
                    <div class="lib-detail-value text-muted">${formatDateTime(currentFine.createdAt)}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Paid At</div>
                    <div class="lib-detail-value text-muted">${currentFine.paidAt ? formatDateTime(currentFine.paidAt) : 'Not paid yet'}</div>
                </div>
            </div>
        `;
    } catch (error) {
        card.classList.add('d-none');
        const alertEl = document.getElementById('detailErrorAlert');
        alertEl.textContent = error.message || 'Could not load fine details.';
        alertEl.classList.remove('d-none');
    }
}

function openPayModal() {
    if (!currentFine) return;

    const days = currentFine.overdueDays ?? 0;
    document.getElementById('payBorrowingCode').textContent = currentFine.borrowingCode || '—';
    document.getElementById('payOverdueDays').textContent = `${days} ${days === 1 ? 'day' : 'days'}`;
    document.getElementById('payAmount').textContent = formatCurrency(currentFine.amount);

    const errAlert = document.getElementById('payModalErrorAlert');
    errAlert.classList.add('d-none');
    errAlert.textContent = '';

    payModalInstance.show();
}

async function handleConfirmPay() {
    if (!currentFine) return;

    const confirmBtn = document.getElementById('confirmPayFineBtn');
    confirmBtn.disabled = true;

    try {
        const response = await fetch(`${FINES_API}/${currentFine.id}/pay`, {
            method: 'PUT'
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errAlert = document.getElementById('payModalErrorAlert');
            errAlert.textContent = errorData.message || 'Could not process fine payment.';
            errAlert.classList.remove('d-none');
            return;
        }

        payModalInstance.hide();
        showPageAlert('Fine marked as paid successfully.', 'success');
        await loadFineDetail();
    } catch {
        const errAlert = document.getElementById('payModalErrorAlert');
        errAlert.textContent = 'Network error. Please make sure the server is running.';
        errAlert.classList.remove('d-none');
    } finally {
        confirmBtn.disabled = false;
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
    return Number.isNaN(num) ? '$0.00' : `$${num.toFixed(2)}`;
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
