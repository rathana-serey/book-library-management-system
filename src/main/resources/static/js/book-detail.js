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
        const stockClass = book.availableCopies > 0 ? 'lib-stock-ok' : 'lib-stock-empty';
        const coverHtml = book.coverImageUrl && book.coverImageUrl.trim()
            ? `<img src="${escapeHtml(book.coverImageUrl)}" alt="${escapeHtml(book.title)}" class="lib-book-cover-lg"
                    onerror="this.outerHTML='<span class=\\'lib-book-cover-lg-placeholder\\'><i class=\\'bi bi-book\\'></i></span>'">`
            : `<span class="lib-book-cover-lg-placeholder" aria-hidden="true"><i class="bi bi-book"></i></span>`;

        card.innerHTML = `
            <div class="d-flex flex-wrap align-items-start gap-4 pb-4 mb-4 border-bottom lib-panel-border">
                <div>${coverHtml}</div>
                <div class="flex-grow-1">
                    <span class="lib-category-pill mb-2">${escapeHtml(book.categoryName || '—')}</span>
                    <h2 class="h4 fw-bold mb-1">${escapeHtml(book.title)}</h2>
                    <div class="text-muted mb-3">by ${escapeHtml(book.author)}</div>
                    <div class="d-flex flex-wrap gap-3 small">
                        <span>Total Copies: <strong>${book.totalCopies ?? 0}</strong></span>
                        <span>Available: <span class="lib-stock-badge ${stockClass}">${book.availableCopies ?? 0}</span></span>
                    </div>
                </div>
            </div>

            <div class="row g-4">
                <div class="col-md-4">
                    <div class="lib-detail-label">ISBN</div>
                    <div class="lib-detail-value">${escapeHtml(book.isbn)}</div>
                </div>
                <div class="col-md-4">
                    <div class="lib-detail-label">Publisher</div>
                    <div class="lib-detail-value">${book.publisher ? escapeHtml(book.publisher) : '—'}</div>
                </div>
                <div class="col-md-4">
                    <div class="lib-detail-label">Publication Year</div>
                    <div class="lib-detail-value">${book.publicationYear ?? '—'}</div>
                </div>
                <div class="col-12">
                    <div class="lib-detail-label">Description</div>
                    <div class="lib-detail-value text-muted">${book.description ? escapeHtml(book.description) : 'No description provided.'}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Created At</div>
                    <div class="lib-detail-value text-muted">${formatDateTime(book.createdAt)}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Last Updated</div>
                    <div class="lib-detail-value text-muted">${formatDateTime(book.updatedAt)}</div>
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

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}