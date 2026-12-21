const CATEGORIES_API = '/api/categories';
const BOOKS_API = '/api/books';

document.addEventListener('DOMContentLoaded', () => {
    bindHomeSearch();
    loadHomeCategories();
    loadFeaturedBooks();
});

function bindHomeSearch() {
    const form = document.getElementById('homeSearchForm');
    const input = document.getElementById('homeSearchInput');
    if (!form || !input) return;

    form.addEventListener('submit', (event) => event.preventDefault());

    let timer;
    input.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            liveSearchBooks(input.value.trim());
        }, 250);
    });
}

async function liveSearchBooks(keyword) {
    const results = document.getElementById('homeLiveResults');
    if (!keyword) {
        results.classList.add('d-none');
        results.innerHTML = '';
        return;
    }

    results.innerHTML =
        '<div class="p-3 text-center text-muted small">Searching...</div>';
    results.classList.remove('d-none');

    try {
        const response = await fetch(
            `${BOOKS_API}/search?keyword=${encodeURIComponent(keyword)}`
        );
        if (!response.ok) throw new Error();

        const books = await response.json();
        if (!Array.isArray(books) || books.length === 0) {
            results.innerHTML =
                '<div class="p-3 text-center text-muted small">No matching books found.</div>';
            return;
        }

        results.innerHTML = books.slice(0, 6).map((book) => `
            <a href="/books/${encodeURIComponent(book.id)}"
               class="lib-home-live-result">
                ${book.coverImageUrl
                    ? `<img src="${escapeHtml(book.coverImageUrl)}"
                            alt="${escapeHtml(book.title)}"
                            class="lib-home-live-result-cover">`
                    : `<span class="lib-home-live-result-placeholder"><i class="bi bi-book"></i></span>`}
                <span>
                    <strong>${escapeHtml(book.title)}</strong>
                    <small>${escapeHtml(book.author || 'Unknown author')} · ${escapeHtml(book.categoryName || 'Uncategorized')}</small>
                </span>
                <span class="lib-home-book-status ${(book.availableCopies ?? 0) > 0 ? 'available' : 'unavailable'}">
                    ${(book.availableCopies ?? 0) > 0 ? 'Available' : 'Unavailable'}
                </span>
            </a>
        `).join('');
    } catch {
        results.innerHTML =
            '<div class="p-3 text-center text-muted small">Could not search books.</div>';
    }
}

async function loadHomeCategories() {
    const grid = document.getElementById('homeCategoryGrid');
    try {
        const response = await fetch(CATEGORIES_API);
        if (!response.ok) throw new Error();

        const categories = await response.json();
        if (!Array.isArray(categories) || categories.length === 0) {
            grid.innerHTML =
                '<div class="col-12 text-center text-muted py-4">No categories available.</div>';
            return;
        }

        grid.innerHTML = categories.slice(0, 5).map((category, index) => `
            <div class="col-6 col-md-4 col-lg">
                <a href="/books?categoryId=${encodeURIComponent(category.id)}"
                   class="lib-home-category-card">
                    <span class="lib-home-category-icon">
                        <i class="bi ${getCategoryIcon(index)}"></i>
                    </span>
                    <strong>${escapeHtml(category.name)}</strong>
                </a>
            </div>
        `).join('');
    } catch {
        grid.innerHTML =
            '<div class="col-12 text-center text-muted py-4">Could not load categories.</div>';
    }
}

async function loadFeaturedBooks() {
    const grid = document.getElementById('homeFeaturedBooks');
    try {
        const response = await fetch(BOOKS_API);
        if (!response.ok) throw new Error();

        const books = await response.json();
        if (!Array.isArray(books) || books.length === 0) {
            grid.innerHTML =
                '<div class="col-12 text-center text-muted py-5">No featured books available.</div>';
            return;
        }

        grid.innerHTML = books.slice(0, 8).map((book) => `
            <div class="col-6 col-md-4 col-lg-3">
                <article class="lib-home-book-card h-100">
                    ${renderCover(book)}
                    <div class="lib-home-book-body">
                        <span class="lib-home-book-category">${escapeHtml(book.categoryName || 'Uncategorized')}</span>
                        <h3>${escapeHtml(book.title)}</h3>
                        <p>${escapeHtml(book.author || 'Unknown author')}</p>
                        <span class="lib-home-book-status ${(book.availableCopies ?? 0) > 0 ? 'available' : 'unavailable'}">
                            ${(book.availableCopies ?? 0) > 0 ? 'Available' : 'Unavailable'}
                        </span>
                        <a href="/books/${encodeURIComponent(book.id)}"
                           class="btn lib-home-view-btn">
                            View Details
                        </a>
                    </div>
                </article>
            </div>
        `).join('');
    } catch {
        grid.innerHTML =
            '<div class="col-12 text-center text-muted py-5">Could not load featured books.</div>';
    }
}

function renderCover(book) {
    if (book.coverImageUrl) {
        return `<img src="${escapeHtml(book.coverImageUrl)}"
                     alt="${escapeHtml(book.title)}"
                     class="lib-home-book-cover"
                     onerror="this.outerHTML='<div class=\\'lib-home-book-cover-placeholder\\'><i class=\\'bi bi-book\\'></i></div>'">`;
    }
    return `<div class="lib-home-book-cover-placeholder">
                <i class="bi bi-book"></i>
            </div>`;
}

function getCategoryIcon(index) {
    const icons = [
        'bi-code-slash',
        'bi-globe2',
        'bi-briefcase',
        'bi-bank',
        'bi-mortarboard'
    ];
    return icons[index % icons.length];
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}
