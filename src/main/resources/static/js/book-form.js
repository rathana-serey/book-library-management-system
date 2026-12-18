const BOOKS_API = '/api/books';
const CATEGORIES_API = '/api/categories';

document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('bookForm');
    const bookId = form.getAttribute('data-book-id');

    await loadCategoriesDropdown();
    if (bookId) {
        await loadBookForEdit(bookId);
    }

    form.addEventListener('submit', (event) => handleSubmit(event, bookId));
});

async function loadCategoriesDropdown() {
    try {
        const response = await fetch(CATEGORIES_API);
        if (!response.ok) {
            return;
        }
        const categories = await response.json();
        const select = document.getElementById('bookCategoryId');
        const optionsHtml = categories
            .map((cat) => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`)
            .join('');
        select.innerHTML = `<option value="">Select category...</option>${optionsHtml}`;
    } catch (error) {
        console.error('Could not load categories:', error);
    }
}

async function loadBookForEdit(bookId) {
    try {
        const response = await fetch(`${BOOKS_API}/${bookId}`);
        if (!response.ok) {
            throw new Error('Book not found.');
        }

        const book = await response.json();
        document.getElementById('bookTitle').value = book.title || '';
        document.getElementById('bookIsbn').value = book.isbn || '';
        document.getElementById('bookAuthor').value = book.author || '';
        document.getElementById('bookCategoryId').value = book.categoryId || '';
        document.getElementById('bookTotalCopies').value = book.totalCopies ?? 0;
        document.getElementById('bookPublisher').value = book.publisher || '';
        document.getElementById('bookPublicationYear').value = book.publicationYear ?? '';
        document.getElementById('bookCoverImageUrl').value = book.coverImageUrl || '';
        document.getElementById('bookDescription').value = book.description || '';

        const metaRow = document.getElementById('editMetaRow');
        metaRow.classList.remove('d-none');
        metaRow.classList.add('d-flex');
        document.getElementById('metaAvailableCopies').textContent =
            `${book.availableCopies ?? 0} / ${book.totalCopies ?? 0}`;
        document.getElementById('metaUpdatedAt').textContent = formatDateTime(book.updatedAt);
    } catch (error) {
        showFormError(error.message || 'Could not load book.');
    }
}

async function handleSubmit(event, bookId) {
    event.preventDefault();
    clearValidation();

    const title = document.getElementById('bookTitle').value.trim();
    const isbn = document.getElementById('bookIsbn').value.trim();
    const author = document.getElementById('bookAuthor').value.trim();
    const categoryIdVal = document.getElementById('bookCategoryId').value;
    const totalCopiesVal = document.getElementById('bookTotalCopies').value;
    const publisher = document.getElementById('bookPublisher').value.trim();
    const yearVal = document.getElementById('bookPublicationYear').value.trim();
    const coverImageUrl = document.getElementById('bookCoverImageUrl').value.trim();
    const description = document.getElementById('bookDescription').value.trim();

    let hasError = false;
    if (!title) {
        document.getElementById('bookTitle').classList.add('is-invalid');
        hasError = true;
    }
    if (!isbn) {
        document.getElementById('bookIsbn').classList.add('is-invalid');
        hasError = true;
    }
    if (!author) {
        document.getElementById('bookAuthor').classList.add('is-invalid');
        hasError = true;
    }
    if (!categoryIdVal) {
        document.getElementById('bookCategoryId').classList.add('is-invalid');
        hasError = true;
    }
    if (totalCopiesVal === '' || Number(totalCopiesVal) < 0) {
        document.getElementById('bookTotalCopies').classList.add('is-invalid');
        hasError = true;
    }
    if (hasError) {
        return;
    }

    const payload = {
        title,
        isbn,
        author,
        categoryId: Number(categoryIdVal),
        totalCopies: Number(totalCopiesVal),
        publisher: publisher || null,
        publicationYear: yearVal ? Number(yearVal) : null,
        coverImageUrl: coverImageUrl || null,
        description: description || null
    };

    const isEdit = Boolean(bookId);
    const url = isEdit ? `${BOOKS_API}/${bookId}` : BOOKS_API;
    const method = isEdit ? 'PUT' : 'POST';

    const saveBtn = document.getElementById('saveBookBtn');
    saveBtn.disabled = true;

    try {
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            handleApiValidationError(errorData);
            return;
        }

        sessionStorage.setItem(
            'bookFlashMessage',
            isEdit ? 'Book updated successfully.' : 'Book created successfully.'
        );
        window.location.href = '/books';
    } catch (error) {
        showFormError('Network error. Please make sure the server is running.');
    } finally {
        saveBtn.disabled = false;
    }
}

function handleApiValidationError(errorData) {
    if (errorData.errors) {
        if (errorData.errors.title) {
            document.getElementById('bookTitle').classList.add('is-invalid');
            document.getElementById('titleErrorFeedback').textContent = errorData.errors.title;
        }
        if (errorData.errors.isbn) {
            document.getElementById('bookIsbn').classList.add('is-invalid');
            document.getElementById('isbnErrorFeedback').textContent = errorData.errors.isbn;
        }
        if (errorData.errors.author) {
            document.getElementById('bookAuthor').classList.add('is-invalid');
            document.getElementById('authorErrorFeedback').textContent = errorData.errors.author;
        }
        if (errorData.errors.categoryId) {
            document.getElementById('bookCategoryId').classList.add('is-invalid');
            document.getElementById('categoryErrorFeedback').textContent = errorData.errors.categoryId;
        }
        if (errorData.errors.totalCopies) {
            document.getElementById('bookTotalCopies').classList.add('is-invalid');
            document.getElementById('totalCopiesErrorFeedback').textContent = errorData.errors.totalCopies;
        }
        return;
    }

    showFormError(errorData.message || errorData.error || 'Could not save book (check ISBN or inputs).');
}

function clearValidation() {
    ['bookTitle', 'bookIsbn', 'bookAuthor', 'bookCategoryId', 'bookTotalCopies'].forEach((id) => {
        document.getElementById(id).classList.remove('is-invalid');
    });
    const alertEl = document.getElementById('formErrorAlert');
    alertEl.classList.add('d-none');
    alertEl.textContent = '';
}

function showFormError(message) {
    const alertEl = document.getElementById('formErrorAlert');
    alertEl.textContent = message;
    alertEl.classList.remove('d-none');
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