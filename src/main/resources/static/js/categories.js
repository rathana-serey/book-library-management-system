const API_BASE = '/api/categories';
const PAGE_SIZE = 6;

let allCategories = [];
let currentPage = 1;
let deleteTargetId = null;

let categoryModalInstance = null;
let deleteModalInstance = null;

document.addEventListener('DOMContentLoaded', () => {
    categoryModalInstance = new bootstrap.Modal(document.getElementById('categoryModal'));
    deleteModalInstance = new bootstrap.Modal(document.getElementById('deleteModal'));

    bindEvents();
    loadCategories();
});

function bindEvents() {
    document.getElementById('openAddModalBtn').addEventListener('click', openAddModal);
    document.getElementById('categoryForm').addEventListener('submit', handleFormSubmit);
    document.getElementById('confirmDeleteBtn').addEventListener('click', handleConfirmDelete);

    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');

    let debounceTimer;
    searchInput.addEventListener('input', () => {
        const keyword = searchInput.value.trim();
        clearSearchBtn.classList.toggle('d-none', keyword.length === 0);

        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            currentPage = 1;
            loadCategories(keyword);
        }, 250);
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.classList.add('d-none');
        currentPage = 1;
        loadCategories();
    });
}

async function loadCategories(keyword = '') {
    const url = keyword
        ? `${API_BASE}/search?keyword=${encodeURIComponent(keyword)}`
        : API_BASE;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Failed to load categories.');
        }
        allCategories = await response.json();
        renderTable();
    } catch (error) {
        showPageAlert(error.message || 'Could not load categories from the server.', 'danger');
    }
}

function renderTable() {
    const tbody = document.getElementById('categoryTableBody');
    const totalBadge = document.getElementById('totalBadge');
    const total = allCategories.length;

    totalBadge.textContent = `${total} ${total === 1 ? 'category' : 'categories'}`;

    if (total === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-5 text-muted">
                    <i class="bi bi-folder2-open fs-3 d-block mb-2"></i>
                    No categories found. Click <strong>Add Category</strong> to create one.
                </td>
            </tr>`;
        renderPagination(0);
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const startIndex = (currentPage - 1) * PAGE_SIZE;
    const pageItems = allCategories.slice(startIndex, startIndex + PAGE_SIZE);

    const role = window.LibAuth?.getSession()?.role?.toUpperCase();
    const canManage = role === 'ADMIN' || role === 'LIBRARIAN';
    const canDelete = role === 'ADMIN';
    tbody.innerHTML = pageItems.map((cat, index) => `
        <tr>
            <td class="text-muted">${startIndex + index + 1}</td>
            <td>
                <div class="d-flex align-items-center gap-2">
                    <span class="lib-cat-icon" aria-hidden="true">
                        <i class="bi bi-tag"></i>
                    </span>
                    <span class="fw-semibold">${escapeHtml(cat.name)}</span>
                </div>
            </td>
            <td class="text-muted">${cat.description ? escapeHtml(cat.description) : '—'}</td>
            <td class="small text-muted">${formatDateTime(cat.createdAt)}</td>
            <td class="small text-muted">${formatDateTime(cat.updatedAt)}</td>
            <td class="text-end">
                ${canManage ? `
                <button type="button"
                        class="btn btn-outline-primary btn-sm lib-action-btn me-1"
                        title="Edit"
                        onclick="openEditModal(${cat.id})">
                    <i class="bi bi-pencil"></i>
                </button>
                ` : ''}
                ${canDelete ? `
                <button type="button"
                        class="btn btn-outline-danger btn-sm lib-action-btn"
                        title="Delete"
                        onclick="openDeleteModal(${cat.id}, '${escapeJs(cat.name)}')">
                    <i class="bi bi-trash"></i>
                </button>
                ` : ''}
            </td>
        </tr>
    `).join('');

    renderPagination(total);
}

function renderPagination(total) {
    const summaryEl = document.getElementById('paginationSummary');
    const listEl = document.getElementById('paginationList');

    if (total === 0) {
        summaryEl.textContent = 'Showing 0 categories';
        listEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, total);
    summaryEl.textContent = `Showing ${start} to ${end} of ${total} categories`;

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
    const totalPages = Math.ceil(allCategories.length / PAGE_SIZE);
    if (page < 1 || page > totalPages) {
        return;
    }
    currentPage = page;
    renderTable();
}

function openAddModal() {
    resetModalForm();
    document.getElementById('categoryModalLabel').textContent = 'Add New Category';
    categoryModalInstance.show();
    setTimeout(() => document.getElementById('categoryName').focus(), 200);
}

function openEditModal(id) {
    const category = allCategories.find((item) => item.id === id);
    if (!category) {
        return;
    }

    resetModalForm();
    document.getElementById('categoryModalLabel').textContent = 'Edit Category';
    document.getElementById('categoryId').value = category.id;
    document.getElementById('categoryName').value = category.name || '';
    document.getElementById('categoryDescription').value = category.description || '';
    categoryModalInstance.show();
}

async function handleFormSubmit(event) {
    event.preventDefault();
    clearModalValidation();

    const id = document.getElementById('categoryId').value;
    const nameInput = document.getElementById('categoryName');
    const descInput = document.getElementById('categoryDescription');
    const name = nameInput.value.trim();
    const description = descInput.value.trim();

    if (!name) {
        nameInput.classList.add('is-invalid');
        document.getElementById('nameErrorFeedback').textContent = 'Category name is required.';
        return;
    }

    const isEdit = Boolean(id);
    const url = isEdit ? `${API_BASE}/${id}` : API_BASE;
    const method = isEdit ? 'PUT' : 'POST';

    const saveBtn = document.getElementById('saveCategoryBtn');
    saveBtn.disabled = true;

    try {
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, description })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            handleApiValidationError(errorData);
            return;
        }

        categoryModalInstance.hide();
        showPageAlert(
            isEdit ? 'Category updated successfully.' : 'Category created successfully.',
            'success'
        );

        const activeKeyword = document.getElementById('searchInput').value.trim();
        await loadCategories(activeKeyword);
    } catch (error) {
        showModalError('Network error. Please make sure the server is running.');
    } finally {
        saveBtn.disabled = false;
    }
}

function openDeleteModal(id, name) {
    deleteTargetId = id;
    document.getElementById('deleteCategoryName').textContent = name;
    deleteModalInstance.show();
}

async function handleConfirmDelete() {
    if (!deleteTargetId) {
        return;
    }

    const confirmBtn = document.getElementById('confirmDeleteBtn');
    confirmBtn.disabled = true;

    try {
        const response = await fetch(`${API_BASE}/${deleteTargetId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to delete category.');
        }

        deleteModalInstance.hide();
        showPageAlert('Category deleted successfully.', 'success');

        const activeKeyword = document.getElementById('searchInput').value.trim();
        await loadCategories(activeKeyword);
    } catch (error) {
        deleteModalInstance.hide();
        showPageAlert(error.message, 'danger');
    } finally {
        confirmBtn.disabled = false;
        deleteTargetId = null;
    }
}

function handleApiValidationError(errorData) {
    if (errorData.errors) {
        if (errorData.errors.name) {
            document.getElementById('categoryName').classList.add('is-invalid');
            document.getElementById('nameErrorFeedback').textContent = errorData.errors.name;
        }
        if (errorData.errors.description) {
            document.getElementById('categoryDescription').classList.add('is-invalid');
            document.getElementById('descriptionErrorFeedback').textContent = errorData.errors.description;
        }
        return;
    }

    showModalError(errorData.message || 'Could not save category.');
}

function resetModalForm() {
    document.getElementById('categoryForm').reset();
    document.getElementById('categoryId').value = '';
    clearModalValidation();
}

function clearModalValidation() {
    document.getElementById('categoryName').classList.remove('is-invalid');
    document.getElementById('categoryDescription').classList.remove('is-invalid');
    const modalAlert = document.getElementById('modalErrorAlert');
    modalAlert.classList.add('d-none');
    modalAlert.textContent = '';
}

function showModalError(message) {
    const modalAlert = document.getElementById('modalErrorAlert');
    modalAlert.textContent = message;
    modalAlert.classList.remove('d-none');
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

function formatDateTime(value) {
    if (!value) {
        return '—';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }
    return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function escapeJs(text) {
    return String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}