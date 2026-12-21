const BORROWINGS_API = '/api/borrowings';
const MEMBERS_API = '/api/members';
const BOOKS_API = '/api/books';

document.addEventListener('DOMContentLoaded', async () => {
    const dueDateInput = document.getElementById('dueDate');
    dueDateInput.min = getTomorrowDateString();
    dueDateInput.value = getDefaultDueDateString();

    const role = window.LibAuth?.getSession()?.role?.toUpperCase();
    const isMember = role === 'MEMBER';
    const memberGroup = document.getElementById('memberFormMemberGroup');
    const memberSelect = document.getElementById('memberId');
    const saveBtn = document.getElementById('saveBorrowingBtn');
    const pageTitle = document.getElementById('borrowingFormTitle');
    const pageSubtitle = document.getElementById('borrowingFormSubtitle');

    if (isMember) {
        if (memberGroup) memberGroup.classList.add('d-none');
        if (memberSelect) memberSelect.required = false;
        if (saveBtn) saveBtn.innerHTML =
            '<i class="bi bi-send-fill me-1"></i> Request Borrowing';
        if (pageTitle) pageTitle.textContent = 'Request Borrowing';
        if (pageSubtitle) pageSubtitle.textContent =
            'Choose a due date and request an available book';
    }

    await Promise.all([
        isMember ? Promise.resolve() : loadMembersDropdown(),
        loadBooksDropdown()
    ]);
    document.getElementById('borrowingForm').addEventListener('submit', handleSubmit);
});

async function loadMembersDropdown() {
    const select = document.getElementById('memberId');
    try {
        const response = await fetch(MEMBERS_API);
        if (!response.ok) throw new Error();
        const members = await response.json();

        const optionsHtml = members
            .map((m) => {
                const disabled = m.status !== 'ACTIVE' ? 'disabled' : '';
                const label = `${m.memberCode} — ${m.fullName} (${m.status})`;
                return `<option value="${m.id}" ${disabled}>${escapeHtml(label)}</option>`;
            })
            .join('');

        select.innerHTML = `<option value="">Select active member...</option>${optionsHtml}`;
    } catch {
        select.innerHTML = `<option value="">Could not load members</option>`;
    }
}

async function loadBooksDropdown() {
    const select = document.getElementById('bookId');
    try {
        const response = await fetch(BOOKS_API);
        if (!response.ok) throw new Error();
        const books = await response.json();

        const optionsHtml = books
            .map((b) => {
                const available = b.availableCopies ?? 0;
                const disabled = available <= 0 ? 'disabled' : '';
                const label = `${b.title} — ${b.author} (Available: ${available})`;
                return `<option value="${b.id}" ${disabled}>${escapeHtml(label)}</option>`;
            })
            .join('');

        select.innerHTML = `<option value="">Select available book...</option>${optionsHtml}`;
        const requestedBookId =
            new URLSearchParams(window.location.search).get('bookId')
            || sessionStorage.getItem('requestedBorrowBookId');

        if (requestedBookId) {
            const optionExists = Array.from(select.options)
                .some((option) => option.value === requestedBookId);
            if (optionExists) {
                select.value = requestedBookId;
            }
            sessionStorage.removeItem('requestedBorrowBookId');
        }
    } catch {
        select.innerHTML = `<option value="">Could not load books</option>`;
    }
}

async function handleSubmit(event) {
    event.preventDefault();
    clearValidation();

    const memberSelect = document.getElementById('memberId');
    const bookSelect = document.getElementById('bookId');
    const dueDateInput = document.getElementById('dueDate');

    const role = window.LibAuth?.getSession()?.role?.toUpperCase();
    const isMember = role === 'MEMBER';
    const memberId = isMember ? 'self' : memberSelect.value;
    const bookId = bookSelect.value;
    const dueDate = dueDateInput.value;

    let hasError = false;
    if (!isMember && !memberId) {
        memberSelect.classList.add('is-invalid');
        hasError = true;
    }
    if (!bookId) {
        bookSelect.classList.add('is-invalid');
        hasError = true;
    }
    if (!dueDate || dueDate < getTomorrowDateString()) {
        dueDateInput.classList.add('is-invalid');
        hasError = true;
    }
    if (hasError) {
        return;
    }

    const saveBtn = document.getElementById('saveBorrowingBtn');
    saveBtn.disabled = true;

    try {
        const endpoint = isMember
            ? `${BORROWINGS_API}/me`
            : BORROWINGS_API;
        const body = isMember
            ? { bookId: Number(bookId), dueDate }
            : { memberId: Number(memberId), bookId: Number(bookId), dueDate };

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            showFormError(errorData.message || 'Could not create borrowing.');
            return;
        }

        sessionStorage.setItem(
            'borrowingFlashMessage',
            isMember
                ? 'Borrowing request submitted. It is pending librarian approval.'
                : 'Borrowing created successfully.'
        );
        window.location.href = '/borrowings';
    } catch {
        showFormError('Network error. Please make sure the server is running.');
    } finally {
        saveBtn.disabled = false;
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

function getDefaultDueDateString() {
    const date = new Date();
    date.setDate(date.getDate() + 14);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function clearValidation() {
    ['memberId', 'bookId', 'dueDate'].forEach((id) => {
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

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}
