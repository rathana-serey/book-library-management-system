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
        const actionHtml = role === 'MEMBER'
            ? `<button type="button" class="btn lib-profile-primary-btn px-4 py-2"
                    ${availableCopies <= 0 ? 'disabled' : ''}
                    onclick="requestBorrow(${book.id})">
                    <i class="bi bi-send-fill me-2"></i>
                    ${availableCopies > 0 ? 'Request to Borrow' : 'Currently Unavailable'}
               </button>`
            : `<a href="/books/${book.id}/edit" class="btn lib-profile-primary-btn px-4 py-2">
                    <i class="bi bi-pencil-fill me-2"></i>Edit Book
               </a>`;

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