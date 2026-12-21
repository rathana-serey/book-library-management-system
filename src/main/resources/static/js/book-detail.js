const BOOKS_API = '/api/books';

document.addEventListener('DOMContentLoaded', loadBookDetail);

async function loadBookDetail() {
    const card = document.getElementById('bookDetailCard');
    const bookId = card.getAttribute('data-book-id');

    try {
        const response = await fetch(`${BOOKS_API}/${bookId}`);
        if (!response.ok) {
            throw new Error('Book not found.');
        }

        const book = await response.json();
        const totalCopies = Number(book.totalCopies ?? 0);
        const availableCopies = Number(book.availableCopies ?? 0);
        const borrowedCopies = Math.max(totalCopies - availableCopies, 0);
        const stockClass = availableCopies > 0 ? 'lib-stock-ok' : 'lib-stock-empty';
        const coverHtml = book.coverImageUrl && book.coverImageUrl.trim()
            ? `<img src="${escapeHtml(book.coverImageUrl)}" alt="${escapeHtml(book.title)}" class="lib-book-detail-cover"
                    onerror="this.outerHTML='<span class=\\'lib-book-detail-cover-placeholder\\'><i class=\\'bi bi-book\\'></i></span>'">`
            : `<span class="lib-book-detail-cover-placeholder" aria-hidden="true"><i class="bi bi-book"></i></span>`;

        const role = window.LibAuth?.getSession()?.role?.toUpperCase();

        let activeHold = null;

        if (role === 'MEMBER') {
            try {
                const response = await fetch('/api/book-holds/me');

                if (response.ok) {
                    const holds = await response.json();
                    activeHold = holds.find((hold) =>
                        Number(hold.bookId) === Number(book.id)
                        && ['WAITING', 'READY_FOR_PICKUP'].includes(hold.status)
                    ) || null;
                }
            } catch {
                // The book detail page can still load if hold history is unavailable.
            }
        }

    const actionHtml = role === 'MEMBER'
        ? (activeHold
            ? `<div class="text-center">
                    <span class="badge text-bg-${activeHold.status === 'READY_FOR_PICKUP' ? 'success' : 'warning'} mb-2">
                        ${escapeHtml(activeHold.status.replaceAll('_', ' '))}
                    </span>
                    ${activeHold.queuePosition
                        ? `<div class="small text-muted">Queue position: ${activeHold.queuePosition}</div>`
                        : ''}
                    ${activeHold.status === 'READY_FOR_PICKUP'
                        ? '<div class="small mt-1">Your book is ready for pickup.</div>'
                        : ''}
                        ${activeHold.status === 'READY_FOR_PICKUP' && activeHold.pickupExpiresAt
                        ? `<div>Pick up before: ${formatDateTime(activeHold.pickupExpiresAt)}</div>`
                        : ''}
            </div>`
            : (availableCopies > 0
                ? `<button type="button" class="btn lib-profile-primary-btn px-4 py-2"
                        onclick="requestBorrow(${book.id})">
                        <i class="bi bi-send-fill me-2"></i>Request to Borrow
                </button>`
                : `<button type="button" class="btn lib-profile-primary-btn px-4 py-2"
                        onclick="joinBookHold(${book.id})">
                        <i class="bi bi-hourglass-split me-2"></i>Join Waiting List
                </button>`))
        : `<div class="d-flex flex-column gap-2">
                <a href="/books/${book.id}/edit"
                class="btn lib-profile-primary-btn px-4 py-2">
                    <i class="bi bi-pencil-fill me-2"></i>Edit Book
                </a>
                <button type="button" class="btn btn-outline-primary px-4 py-2"
                        onclick="loadHoldQueue(${book.id})">
                    <i class="bi bi-list-ol me-2"></i>View Hold Queue
                </button>
        </div>`;

        card.innerHTML = `
            <section class="lib-book-detail-hero mb-4">
                <div class="lib-book-detail-cover-wrap">${coverHtml}</div>
                <div class="lib-book-detail-main">
                    <h2 class="lib-book-detail-title">${escapeHtml(book.title)}</h2>
                    <div class="lib-book-detail-meta">
                        <div><i class="bi bi-person-fill"></i><strong>Author:</strong> ${escapeHtml(book.author || '—')}</div>
                        <div><i class="bi bi-upc-scan"></i><strong>ISBN:</strong> ${escapeHtml(book.isbn || '—')}</div>
                        <div><i class="bi bi-tag-fill"></i><strong>Category:</strong> ${escapeHtml(book.categoryName || '—')}</div>
                        <div><i class="bi bi-building"></i><strong>Publisher:</strong> ${escapeHtml(book.publisher || '—')}</div>
                        <div><i class="bi bi-calendar3"></i><strong>Publication Year:</strong> ${book.publicationYear ?? '—'}</div>
                    </div>
                    <span class="lib-book-detail-availability ${stockClass}">
                        <i class="bi ${availableCopies > 0 ? 'bi-box-seam-fill' : 'bi-x-circle-fill'}"></i>
                        Available Copies: ${availableCopies} / ${totalCopies}
                    </span>
                </div>
                <div class="lib-book-detail-action">${actionHtml}</div>
            </section>

            <section id="holdQueuePanel" class="lib-book-detail-card mb-4 d-none">
                <header class="lib-book-detail-card-header">
                    <i class="bi bi-hourglass-split"></i>
                    <h3>Waiting List</h3>
                </header>
                <div class="table-responsive">
                    <table class="table align-middle mb-0">
                        <thead>
                            <tr>
                                <th>Position</th>
                                <th>Member</th>
                                <th>Requested</th>
                                <th class="text-end">Action</th>
                            </tr>
                        </thead>
                        <tbody id="holdQueueBody"></tbody>
                    </table>
                </div>
            </section>

        <section id="readyHoldsPanel" class="lib-book-detail-card mb-4 d-none">
            <header class="lib-book-detail-card-header">
                <i class="bi bi-bookmark-check-fill"></i>
                <h3>Ready for Pickup</h3>
            </header>
            <div class="table-responsive">
                <table class="table align-middle mb-0">
                    <thead><tr><th>Member</th><th>Ready Since</th><th class="text-end">Action</th></tr></thead>
                    <tbody id="readyHoldsBody"></tbody>
                </table>
            </div>
        </section>

            <section id="myHoldPanel" class="alert alert-info d-none mb-4" role="status"></section>

            <section class="lib-book-detail-description mb-4">
                <div class="lib-book-detail-section-title">
                    <i class="bi bi-file-earmark-text-fill"></i>
                    <h3>Description</h3>
                </div>
                <p>${book.description ? escapeHtml(book.description) : 'No description provided.'}</p>
            </section>

            <div class="row g-4">
                <div class="col-lg-6">
                    <section class="lib-book-detail-card h-100">
                        <header class="lib-book-detail-card-header">
                            <i class="bi bi-info-circle-fill"></i>
                            <h3>Book Information</h3>
                        </header>
                        <div class="lib-book-detail-card-body">
                            ${bookDetailRow('ISBN', book.isbn)}
                            ${bookDetailRow('Publisher', book.publisher)}
                            ${bookDetailRow('Publication Year', book.publicationYear)}
                            ${bookDetailRow('Category', book.categoryName)}
                        </div>
                    </section>
                </div>
                <div class="col-lg-6">
                    <section class="lib-book-detail-card h-100">
                        <header class="lib-book-detail-card-header">
                            <i class="bi bi-stack"></i>
                            <h3>Book Statistics</h3>
                        </header>
                        <div class="lib-book-detail-card-body">
                            ${bookDetailRow('Total Copies', totalCopies, 'bi-book-fill')}
                            ${bookDetailRow('Available Copies', availableCopies, 'bi-check-circle-fill', 'text-success')}
                            ${bookDetailRow('Borrowed Copies', borrowedCopies, 'bi-arrow-left-right', 'text-primary')}
                        </div>
                    </section>
                </div>
            </div>
        `;

        if (role === 'MEMBER') {
            await loadMyBookHolds(book.id);
        } else if (role === 'ADMIN' || role === 'LIBRARIAN') {
            await Promise.all([loadHoldQueue(book.id), loadReadyHolds(book.id)]);
        }
    } catch (error) {
        card.classList.add('d-none');
        const alertEl = document.getElementById('detailErrorAlert');
        alertEl.textContent = error.message || 'Could not load book details.';
        alertEl.classList.remove('d-none');
    }
}

function formatDateTime(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function bookDetailRow(label, value, icon = '', valueClass = '') {
    return `
        <div class="lib-book-detail-row">
            <span>${icon ? `<i class="bi ${icon} ${valueClass} me-2"></i>` : ''}${escapeHtml(label)}</span>
            <strong>${escapeHtml(value ?? '—')}</strong>
        </div>`;
}

function requestBorrow(bookId) {
    sessionStorage.setItem('requestedBorrowBookId', String(bookId));
    window.location.href = `/borrowings/new?bookId=${encodeURIComponent(bookId)}`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}

async function joinBookHold(bookId) {
    try {
        const response = await fetch(`/api/book-holds/me/${bookId}`, {
            method: 'POST'
        });

        if (!response.ok) {
            throw new Error(await getHoldError(response, 'Could not join the waiting list.'));
        }

        await loadMyBookHolds(bookId);
    } catch (error) {
        showHoldMessage(error.message, 'danger');
    }
}

async function loadMyBookHolds(bookId) {
    const panel = document.getElementById('myHoldPanel');

    try {
        const response = await fetch('/api/book-holds/me');
        if (!response.ok) {
            throw new Error(await getHoldError(response, 'Could not load your holds.'));
        }

        const holds = await response.json();
        const hold = holds.find((item) =>
            Number(item.bookId) === Number(bookId)
            && ['WAITING', 'READY_FOR_PICKUP'].includes(item.status)
        );

        if (!hold) {
            panel.classList.add('d-none');
            return;
        }

        panel.className = 'alert alert-info mb-4';
        panel.innerHTML = `
            <div class="d-flex justify-content-between align-items-center gap-3">
                <div>
                    <strong>Your hold: ${escapeHtml(hold.status.replaceAll('_', ' '))}</strong>
                    ${hold.queuePosition
                        ? `<div>Queue position: ${hold.queuePosition}</div>`
                        : ''}
                    ${hold.status === 'READY_FOR_PICKUP'
                        ? '<div>Please contact the library to pick up your book.</div>'
                        : ''}
                    ${hold.status === 'READY_FOR_PICKUP' && hold.pickupExpiresAt
                        ? `<div>Pick up before: ${formatDateTime(hold.pickupExpiresAt)}</div>`
                        : ''}
                </div>
                <button type="button" class="btn btn-sm btn-outline-danger"
                        onclick="cancelMyBookHold(${hold.id}, ${bookId})">
                    Cancel hold
                </button>
            </div>`;
    } catch (error) {
        showHoldMessage(error.message, 'danger');
    }
}

async function cancelMyBookHold(holdId, bookId) {
    try {
        const response = await fetch(`/api/book-holds/me/${holdId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error(await getHoldError(response, 'Could not cancel the hold.'));
        }

        showHoldMessage('Your hold was cancelled.', 'success');
        await loadMyBookHolds(bookId);
    } catch (error) {
        showHoldMessage(error.message, 'danger');
    }
}

async function loadHoldQueue(bookId) {
    const panel = document.getElementById('holdQueuePanel');
    const tbody = document.getElementById('holdQueueBody');

    if (!panel || !tbody) return;

    panel.classList.remove('d-none');
    tbody.innerHTML = `
        <tr><td colspan="4" class="text-center text-muted py-3">
            Loading waiting list...
        </td></tr>`;

    try {
        const response = await fetch(`/api/book-holds/book/${bookId}/queue`);
        if (!response.ok) {
            throw new Error(await getHoldError(response, 'Could not load the waiting list.'));
        }

        const holds = await response.json();

        if (holds.length === 0) {
            tbody.innerHTML = `
                <tr><td colspan="4" class="text-center text-muted py-3">
                    No members are waiting for this book.
                </td></tr>`;
            return;
        }

        const role = window.LibAuth?.getSession()?.role?.toUpperCase();

        tbody.innerHTML = holds.map((hold) => `
            <tr>
                <td>${hold.queuePosition ?? '—'}</td>
                <td>
                    <div class="fw-semibold">${escapeHtml(hold.memberName)}</div>
                    <div class="small text-muted">${escapeHtml(hold.memberCode)}</div>
                </td>
                <td>${formatDateTime(hold.requestedAt)}</td>
                <td class="text-end text-nowrap">
                    ${role === 'LIBRARIAN' && hold.queuePosition === 1
                        ? `<button type="button" class="btn btn-sm btn-success"
                                   onclick="markHoldReady(${hold.id}, ${bookId})">
                               Mark ready
                           </button>`
                        : ''}
                    <button type="button" class="btn btn-sm btn-outline-danger"
                            onclick="cancelHoldAsStaff(${hold.id}, ${bookId})">
                        Cancel
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        tbody.innerHTML = `
            <tr><td colspan="4" class="text-center text-danger py-3">
                ${escapeHtml(error.message)}
            </td></tr>`;
    }
}

async function loadReadyHolds(bookId) {
    const panel = document.getElementById('readyHoldsPanel');
    const tbody = document.getElementById('readyHoldsBody');
    if (!panel || !tbody) return;

    panel.classList.remove('d-none');
    tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3">Loading ready holds...</td></tr>';

    try {
        const response = await fetch(`/api/book-holds/book/${bookId}/ready`);
        if (!response.ok) {
            throw new Error(await getHoldError(response, 'Could not load ready holds.'));
        }
        const holds = await response.json();
        if (!holds.length) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3">No holds are ready for pickup.</td></tr>';
            return;
        }

        const role = window.LibAuth?.getSession()?.role?.toUpperCase();
        tbody.innerHTML = holds.map((hold) => `
            <tr>
                <td><div class="fw-semibold">${escapeHtml(hold.memberName)}</div>
                    <div class="small text-muted">${escapeHtml(hold.memberCode)}</div></td>
                <td>${formatDateTime(hold.readyAt)}</td>
                <td class="text-end">
                    ${role === 'LIBRARIAN'
                        ? `<button type="button" class="btn btn-sm btn-primary"
                                   onclick="checkoutReadyHold(${hold.id}, ${bookId})">Checkout</button>`
                        : '<span class="small text-muted">Librarian checkout required</span>'}
                </td>
            </tr>`).join('');
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="3" class="text-center text-danger py-3">${escapeHtml(error.message)}</td></tr>`;
    }
}

async function checkoutReadyHold(holdId, bookId) {
    const dueDate = window.prompt(
        'Enter the borrowing due date (YYYY-MM-DD):',
        getDefaultHoldDueDate()
    );
    if (!dueDate) return;

    try {
        const response = await fetch(`/api/book-holds/${holdId}/checkout`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dueDate })
        });
        if (!response.ok) {
            throw new Error(await getHoldError(response, 'Could not checkout this hold.'));
        }
        const result = await response.json();
        await loadReadyHolds(bookId);
        showHoldMessage(`Checkout created: ${result.borrowingCode}`, 'success');
    } catch (error) {
        showHoldMessage(error.message, 'danger');
    }
}

function getDefaultHoldDueDate() {
    const date = new Date();
    date.setDate(date.getDate() + 14);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

async function markHoldReady(holdId, bookId) {
    try {
        const response = await fetch(`/api/book-holds/${holdId}/ready`, {
            method: 'POST'
        });

        if (!response.ok) {
            throw new Error(await getHoldError(response, 'Could not mark the hold ready.'));
        }

        await loadHoldQueue(bookId);
        await loadReadyHolds(bookId);
        showHoldMessage('The book is reserved and ready for pickup.', 'success');
    } catch (error) {
        showHoldMessage(error.message, 'danger');
    }
}

async function cancelHoldAsStaff(holdId, bookId) {
    try {
        const response = await fetch(`/api/book-holds/${holdId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error(await getHoldError(response, 'Could not cancel the hold.'));
        }

        await loadHoldQueue(bookId);
        await loadReadyHolds(bookId);
    } catch (error) {
        showHoldMessage(error.message, 'danger');
    }
}

async function getHoldError(response, fallback) {
    const data = await response.json().catch(() => ({}));
    return data.message || fallback;
}

function showHoldMessage(message, type) {
    const panel = document.getElementById('myHoldPanel');
    if (!panel) return;

    panel.className = `alert alert-${type} mb-4`;
    panel.textContent = message;
}
