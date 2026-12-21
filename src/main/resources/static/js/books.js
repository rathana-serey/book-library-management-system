const BOOKS_API = '/api/books';
const CATEGORIES_API = '/api/categories';
const PAGE_SIZE = 6;

let allBooks = [];
let currentPage = 1;
let currentSort = 'default';
let deleteTargetId = null;

document.addEventListener('DOMContentLoaded', async () => {
    bindEvents();
    showFlashMessage();
    await loadCategoriesDropdown();
    applyHomepageQuery();
});

async function applyHomepageQuery() {
    const params = new URLSearchParams(window.location.search);
    const keyword = params.get('keyword') || '';
    const categoryId = params.get('categoryId') || '';
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');

    if (searchInput) searchInput.value = keyword;
    if (categoryFilter) categoryFilter.value = categoryId;
    updateClearButton();
    await loadBooks(keyword, categoryId);
}

function bindEvents() {
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    const sortSelect = document.getElementById('sortSelect');
    const clearBtn = document.getElementById('clearFilterBtn');

    document.getElementById('filterForm').addEventListener('submit', (event) => {
        event.preventDefault();
        currentPage = 1;
        applyFilters();
    });

    categoryFilter.addEventListener('change', () => {
        currentPage = 1;
        updateClearButton();
        applyFilters();
    });

    sortSelect.addEventListener('change', () => {
        currentSort = sortSelect.value;
        currentPage = 1;
        updateClearButton();
        sortBooks();
    });

    searchInput.addEventListener('input', updateClearButton);

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        categoryFilter.value = '';
        sortSelect.value = 'default';
        currentSort = 'default';
        updateClearButton();
        currentPage = 1;
        loadBooks();
    });
}

function updateClearButton() {
    const hasSearch = document.getElementById('searchInput').value.trim().length > 0;
    const hasCategory = document.getElementById('categoryFilter').value !== '';
    const hasSort = document.getElementById('sortSelect').value !== 'default';
    document.getElementById('clearFilterBtn').classList.toggle('d-none', !hasSearch && !hasCategory && !hasSort);
}

function showFlashMessage() {
    const msg = sessionStorage.getItem('bookFlashMessage');
    if (msg) {
        sessionStorage.removeItem('bookFlashMessage');
        showPageAlert(msg, 'success');
    }
}

async function loadCategoriesDropdown() {
    try {
        const response = await fetch(CATEGORIES_API);
        if (!response.ok) {
            return;
        }
        const categories = await response.json();
        const filterSelect = document.getElementById('categoryFilter');
        const optionsHtml = categories
            .map((cat) => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`)
            .join('');
        filterSelect.innerHTML = `<option value="">All Categories</option>${optionsHtml}`;
    } catch (error) {
        console.error('Could not load categories:', error);
    }
}

async function applyFilters() {
    const keyword = document.getElementById('searchInput').value.trim();
    const categoryId = document.getElementById('categoryFilter').value;
    updateClearButton();
    await loadBooks(keyword, categoryId);
}

async function loadBooks(keyword = '', categoryId = '') {
    window.LibListUi.loading('bookTableBody', 8, 'Loading books...');
    renderPagination(0);
    window.LibListUi.clearPageError();
    let url = BOOKS_API;
    if (categoryId) {
        url = `${BOOKS_API}/category/${categoryId}`;
    } else if (keyword) {
        url = `${BOOKS_API}/search?keyword=${encodeURIComponent(keyword)}`;
    }

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(await window.LibListUi.getApiErrorMessage(response, 'Could not load books.'));
        }

        let books = await response.json();
        if (categoryId && keyword) {
            const q = keyword.toLowerCase();
            books = books.filter((book) =>
                (book.title && book.title.toLowerCase().includes(q)) ||
                (book.author && book.author.toLowerCase().includes(q))
            );
        }

        allBooks = window.LibListUi.sort(books, currentSort, {
            titleAsc: { value: (book) => book.title || '' },
            titleDesc: { value: (book) => book.title || '', direction: 'desc' },
            authorAsc: { value: (book) => book.author || '' },
            availableDesc: { value: (book) => Number(book.availableCopies || 0), direction: 'desc' }
        });
        renderTable();
    } catch (error) {
        allBooks = [];
        const message = window.LibListUi.getUserErrorMessage(error, 'Could not load books.');
        window.LibListUi.error('bookTableBody', 8, message);
        renderPagination(0);
        showPageAlert(message, 'danger');
    }
}

function sortBooks() {
    allBooks = window.LibListUi.sort(allBooks, currentSort, {
        titleAsc: { value: (book) => book.title || '' },
        titleDesc: { value: (book) => book.title || '', direction: 'desc' },
        authorAsc: { value: (book) => book.author || '' },
        availableDesc: { value: (book) => Number(book.availableCopies || 0), direction: 'desc' }
    });
    renderTable();
}

function renderTable() {
    const tbody = document.getElementById('bookTableBody');
    const total = allBooks.length;

    if (total === 0) {
        const hasFilters = document.getElementById('searchInput').value.trim()
            || document.getElementById('categoryFilter').value;
        const emptyMessage = hasFilters
            ? 'No books match your search. Try changing or clearing your filters.'
            : (window.LibAuth?.getSession()?.role?.toUpperCase() === 'MEMBER'
                ? 'No books are available yet.'
                : 'No books are available yet. Click Add Book to create one.');
        window.LibListUi.empty('bookTableBody', 8, emptyMessage);
        renderPagination(0);
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const pageItems = allBooks.slice(startIndex, startIndex + PAGE_SIZE);

    const role = window.LibAuth?.getSession()?.role?.toUpperCase();
    const canManage = role === 'ADMIN' || role === 'LIBRARIAN';
    const canDelete = role === 'ADMIN';

    tbody.innerHTML = pageItems.map((book, index) => {
        const stockClass = book.availableCopies > 0 ? 'lib-stock-ok' : 'lib-stock-empty';
        const borrowAction = role === 'MEMBER'
            ? `<button type="button"
                       class="btn btn-primary btn-sm lib-action-btn"
                       title="${book.availableCopies > 0 ? 'Borrow Book' : 'No copies available'}"
                       ${book.availableCopies > 0 ? '' : 'disabled'}
                       onclick="openMemberBorrowForm(${book.id})">
                   <i class="bi bi-send-fill"></i>
               </button>`
            : '';
        return `
            <tr>
                <td class="text-muted">${startIndex + index + 1}</td>
                <td>${renderCoverHtml(book.coverImageUrl, book.title)}</td>
                <td>
                    <div class="fw-semibold">${escapeHtml(book.title)}</div>
                    <div class="small text-muted">ISBN: ${escapeHtml(book.isbn)}</div>
                </td>
                <td class="text-muted">${escapeHtml(book.author)}</td>
                <td>
                    <span class="lib-category-pill">${escapeHtml(book.categoryName || '—')}</span>
                </td>
                <td class="text-center fw-medium">${book.totalCopies ?? 0}</td>
                <td class="text-center">
                    <span class="lib-stock-badge ${stockClass}">${book.availableCopies ?? 0}</span>
                </td>
                <td class="text-end text-nowrap">
                    <div class="d-inline-flex align-items-center gap-1">
                        <a href="/books/${book.id}"
                           class="btn btn-outline-secondary btn-sm lib-action-btn"
                           title="View Details">
                            <i class="bi bi-eye"></i>
                        </a>
                        ${borrowAction}
                        ${canManage ? `<a href="/books/${book.id}/edit"
                           class="btn btn-outline-primary btn-sm lib-action-btn"
                           title="Edit">
                            <i class="bi bi-pencil"></i>
                        </a>` : ''}
                        ${canDelete ? `<button type="button"
                                class="btn btn-outline-danger btn-sm lib-action-btn"
                                title="Delete"
                                onclick="openDeleteModal(${book.id}, '${escapeJs(book.title)}')">
                            <i class="bi bi-trash"></i>
                        </button>` : ''}
                    </div>
                </td>
            </tr>`;
    }).join('');

    renderPagination(total);
}

function renderCoverHtml(url, title) {
    if (url && url.trim()) {
        return `
            <img src="${escapeHtml(url)}" alt="${escapeHtml(title)}" class="lib-book-cover"
                 onerror="this.outerHTML='<span class=\\'lib-book-cover-placeholder\\'><i class=\\'bi bi-book\\'></i></span>'">`;
    }
    return `<span class="lib-book-cover-placeholder" aria-hidden="true"><i class="bi bi-book"></i></span>`;
}

function renderPagination(total) {
    const summaryEl = document.getElementById('paginationSummary');
    const listEl = document.getElementById('paginationList');

    if (total === 0) {
        summaryEl.textContent = 'Showing 0 books';
        listEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, total);
    summaryEl.textContent = `Showing ${start} to ${end} of ${total} books`;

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
    const totalPages = Math.ceil(allBooks.length / PAGE_SIZE);
    if (page < 1 || page > totalPages) {
        return;
    }
    currentPage = page;
    renderTable();
}

async function openDeleteModal(id, title) {
    const confirmed = await window.LibConfirm.confirm({
        title: 'Delete Book',
        message: `Delete "${title}"? Books with borrowing records may be protected from deletion.`,
        confirmLabel: 'Delete',
        confirmClass: 'btn-danger'
    });
    if (!confirmed) return;

    deleteTargetId = id;
    await handleConfirmDelete();
}

async function handleConfirmDelete() {
    if (!deleteTargetId) {
        return;
    }

    try {
        const response = await fetch(`${BOOKS_API}/${deleteTargetId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error(await window.LibListUi.getApiErrorMessage(response, 'Could not delete this book.'));
        }

        showPageAlert('Book deleted successfully.', 'success');
        await applyFilters();
    } catch (error) {
        showPageAlert(window.LibListUi.getUserErrorMessage(error, 'Could not delete this book.'), 'danger');
    } finally {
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

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}

function escapeJs(text) {
    return String(text ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function openMemberBorrowForm(bookId) {
    window.location.href =
        `/borrowings/new?bookId=${encodeURIComponent(bookId)}`;
}
