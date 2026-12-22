/**
 * Shared authentication session manager & JWT fetch interceptor.
 * Installed immediately so page scripts calling /api/** automatically include the Bearer token.
 */
(function initAuthInterceptor() {
    const AUTH_KEY = 'lib-auth-session';

    const LibAuth = {
        getSession() {
            const raw = localStorage.getItem(AUTH_KEY) || sessionStorage.getItem(AUTH_KEY);
            if (!raw) return null;
            try {
                return JSON.parse(raw);
            } catch {
                return null;
            }
        },
        getToken() {
            return this.getSession()?.token || null;
        },
        setSession(data, remember = true) {
            this.clearSession();
            const payload = JSON.stringify({
                token: data.token,
                tokenType: data.tokenType || 'Bearer',
                email: data.email,
                fullName: data.fullName,
                role: data.role
            });
            if (remember) {
                localStorage.setItem(AUTH_KEY, payload);
            } else {
                sessionStorage.setItem(AUTH_KEY, payload);
            }
        },
        clearSession() {
            localStorage.removeItem(AUTH_KEY);
            sessionStorage.removeItem(AUTH_KEY);
        },
        logout(redirectToLogin = true) {
            this.clearSession();
            if (redirectToLogin) {
                sessionStorage.setItem('libAuthFlash', JSON.stringify({
                    type: 'info',
                    message: 'You have been logged out.'
                }));
                window.location.href = '/login';
            }
        }
    };

    window.LibAuth = LibAuth;

    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
        const url = typeof input === 'string' ? input : input?.url || '';
        const isApiCall = url.startsWith('/api/') || url.includes(`${window.location.origin}/api/`);
        const isAuthEndpoint = url.includes('/api/auth/');

        const token = LibAuth.getToken();
        if (isApiCall && !isAuthEndpoint && token) {
            const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
            if (!headers.has('Authorization')) {
                headers.set('Authorization', `Bearer ${token}`);
            }
            init = { ...init, headers };
        }

        const response = await nativeFetch(input, init);

        if (isApiCall && !isAuthEndpoint && (response.status === 401 || (response.status === 403 && !token))) {
            const currentPath = window.location.pathname;
            if (currentPath !== '/login' && currentPath !== '/register') {
                LibAuth.clearSession();
                sessionStorage.setItem('libAuthFlash', JSON.stringify({
                    type: 'warning',
                    message: 'Please log in to continue.'
                }));
                window.location.href = `/login?next=${encodeURIComponent(currentPath + window.location.search)}`;
            }
        }

        return response;
    };
})();

/**
 * Shared Bootstrap toast helper for success and informational UI actions.
 */
(function initToastHelper() {
    const TYPE_CONFIG = {
        success: {
            icon: 'bi-check-circle-fill',
            iconClass: 'text-success'
        },
        danger: {
            icon: 'bi-exclamation-triangle-fill',
            iconClass: 'text-danger'
        },
        warning: {
            icon: 'bi-exclamation-circle-fill',
            iconClass: 'text-warning'
        },
        info: {
            icon: 'bi-info-circle-fill',
            iconClass: 'text-primary'
        }
    };

    function ensureToastElement() {
        let toastEl = document.getElementById('libToast');
        if (toastEl) {
            return toastEl;
        }

        const container = document.createElement('div');
        container.id = 'libToastContainer';
        container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        container.style.zIndex = '1080';
        container.innerHTML = `
            <div id="libToast"
                 class="toast align-items-center lib-toast border-0"
                 role="status"
                 aria-live="polite"
                 aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body d-flex align-items-center gap-2">
                        <i id="libToastIcon" class="bi bi-check-circle-fill text-success"></i>
                        <span id="libToastMessage"></span>
                    </div>
                    <button type="button"
                            class="btn-close me-2 m-auto"
                            data-bs-dismiss="toast"
                            aria-label="Close"></button>
                </div>
            </div>`;
        document.body.appendChild(container);
        return container.querySelector('#libToast');
    }

    function show(message, type = 'success', delay = 3200) {
        if (!message || typeof bootstrap === 'undefined') {
            return;
        }

        const toastEl = ensureToastElement();
        const messageEl = document.getElementById('libToastMessage');
        const iconEl = document.getElementById('libToastIcon');
        const config = TYPE_CONFIG[type] || TYPE_CONFIG.info;

        messageEl.textContent = message;
        iconEl.className = `bi ${config.icon} ${config.iconClass}`;

        bootstrap.Toast.getOrCreateInstance(toastEl, { delay }).show();
    }

    window.LibToast = {
        show,
        success(message, delay) {
            show(message, 'success', delay);
        },
        danger(message, delay) {
            show(message, 'danger', delay);
        },
        warning(message, delay) {
            show(message, 'warning', delay);
        },
        info(message, delay) {
            show(message, 'info', delay);
        }
    };
})();

/**
 * Shared Bootstrap confirmation dialog for destructive or important actions.
 */
(function initConfirmHelper() {
    let activeResolve = null;

    function ensureConfirmModal() {
        let modalEl = document.getElementById('libConfirmModal');
        if (modalEl) {
            return modalEl;
        }

        const wrapper = document.createElement('div');
        wrapper.innerHTML = `
            <div class="modal fade"
                 id="libConfirmModal"
                 tabindex="-1"
                 aria-labelledby="libConfirmModalLabel"
                 aria-hidden="true">
                <div class="modal-dialog modal-dialog-centered modal-sm">
                    <div class="modal-content lib-modal">
                        <div class="modal-header border-bottom-0 pb-1">
                            <h5 class="modal-title fw-bold" id="libConfirmModalLabel">Confirm Action</h5>
                            <button type="button"
                                    class="btn-close"
                                    data-bs-dismiss="modal"
                                    aria-label="Close"></button>
                        </div>
                        <div class="modal-body pt-1">
                            <p id="libConfirmMessage" class="text-muted mb-0"></p>
                        </div>
                        <div class="modal-footer border-top-0 pt-1">
                            <button type="button"
                                    class="btn btn-light border btn-sm px-3"
                                    data-bs-dismiss="modal">Cancel</button>
                            <button type="button"
                                    id="libConfirmButton"
                                    class="btn btn-danger btn-sm px-3">Confirm</button>
                        </div>
                    </div>
                </div>
            </div>`;
        document.body.appendChild(wrapper.firstElementChild);

        modalEl = document.getElementById('libConfirmModal');
        const confirmButton = document.getElementById('libConfirmButton');

        confirmButton.addEventListener('click', () => {
            if (activeResolve) {
                const resolve = activeResolve;
                activeResolve = null;
                resolve(true);
            }
            bootstrap.Modal.getOrCreateInstance(modalEl).hide();
        });

        modalEl.addEventListener('hidden.bs.modal', () => {
            if (activeResolve) {
                const resolve = activeResolve;
                activeResolve = null;
                resolve(false);
            }
        });

        return modalEl;
    }

    function confirm(options = {}) {
        if (typeof bootstrap === 'undefined') {
            return Promise.resolve(false);
        }

        const modalEl = ensureConfirmModal();
        const titleEl = document.getElementById('libConfirmModalLabel');
        const messageEl = document.getElementById('libConfirmMessage');
        const confirmButton = document.getElementById('libConfirmButton');

        titleEl.textContent = options.title || 'Confirm Action';
        messageEl.textContent = options.message || 'Are you sure?';
        confirmButton.textContent = options.confirmLabel || 'Confirm';
        confirmButton.className =
            `btn ${options.confirmClass || 'btn-danger'} btn-sm px-3`;

        const result = new Promise((resolve) => {
            activeResolve = resolve;
        });

        bootstrap.Modal.getOrCreateInstance(modalEl).show();
        return result;
    }

    window.LibConfirm = { confirm };
})();

/** Shared table states, API errors, and sorting for list pages. */
(function initListUiHelper() {
    function renderState(tbodyId, colSpan, kind, message) {
        const tbody = document.getElementById(tbodyId);
        if (!tbody) return;

        const row = document.createElement('tr');
        const cell = document.createElement('td');
        cell.colSpan = colSpan;
        cell.className = 'text-center py-5 text-muted';
        cell.setAttribute('aria-live', kind === 'loading' ? 'polite' : 'off');

        if (kind === 'loading') {
            const spinner = document.createElement('span');
            spinner.className = 'spinner-border spinner-border-sm me-2';
            spinner.setAttribute('aria-hidden', 'true');
            cell.appendChild(spinner);
        } else if (kind === 'empty') {
            const icon = document.createElement('i');
            icon.className = 'bi bi-inbox fs-3 d-block mb-2';
            icon.setAttribute('aria-hidden', 'true');
            cell.appendChild(icon);
        } else if (kind === 'error') {
            const icon = document.createElement('i');
            icon.className = 'bi bi-exclamation-triangle fs-3 d-block mb-2 text-danger';
            icon.setAttribute('aria-hidden', 'true');
            cell.appendChild(icon);
        }

        const text = document.createElement('span');
        text.textContent = message;
        cell.appendChild(text);
        row.appendChild(cell);
        tbody.replaceChildren(row);
    }

    async function getApiErrorMessage(response, fallback) {
        const payload = await response.json().catch(() => null);
        if (typeof payload === 'string' && payload.trim()) return payload;
        if (payload?.message) return payload.message;
        if (payload?.errors && typeof payload.errors === 'object') {
            return Object.values(payload.errors).filter(Boolean).join(' ');
        }
        return fallback;
    }

    function getUserErrorMessage(error, fallback) {
        if (error instanceof TypeError) {
            return 'Network error. Check your connection and try again.';
        }
        return error?.message || fallback;
    }

    function sort(items, key, definitions) {
        const definition = definitions[key];
        if (!definition) return [...items];
        const direction = definition.direction === 'desc' ? -1 : 1;
        return [...items].sort((left, right) => {
            const a = definition.value(left);
            const b = definition.value(right);
            if (a == null && b == null) return 0;
            if (a == null) return 1;
            if (b == null) return -1;
            if (typeof a === 'number' && typeof b === 'number') {
                return (a - b) * direction;
            }
            return String(a).localeCompare(String(b), undefined, {
                numeric: true,
                sensitivity: 'base'
            }) * direction;
        });
    }

    function clearPageError() {
        const alert = document.getElementById('pageAlert');
        if (alert?.classList.contains('alert-danger')) {
            alert.classList.add('d-none');
        }
    }

    window.LibListUi = {
        loading: (tbodyId, colSpan, message) => renderState(tbodyId, colSpan, 'loading', message),
        empty: (tbodyId, colSpan, message) => renderState(tbodyId, colSpan, 'empty', message),
        error: (tbodyId, colSpan, message) => renderState(tbodyId, colSpan, 'error', message),
        getApiErrorMessage,
        getUserErrorMessage,
        sort,
        clearPageError
};
})();

document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initAuthUi();
    initRouteAccess();
    initComingSoonLinks();
});

/**
 * Applies basic page access rules for the role stored in the browser session.
 * REST endpoints remain protected by Spring Security.
 */
function initRouteAccess() {
    const session = window.LibAuth?.getSession();
    const role = session?.role?.toUpperCase();
    const path = window.location.pathname;

    if (!session && (
        path.startsWith('/profile') ||
        path.startsWith('/notifications') ||
        path.startsWith('/staff-activity') ||
        path.startsWith('/dashboard') ||
        path.startsWith('/admin') ||
        path.startsWith('/librarian') ||
        path.startsWith('/members') ||
        path.startsWith('/borrowings') ||
        path.startsWith('/fines') ||
        path.startsWith('/reports') ||
        path.startsWith('/users')
    )) {
        window.location.href =
            `/login?next=${encodeURIComponent(path + window.location.search)}`;
        return;
    }

    if (role && role !== 'MEMBER' && path.startsWith('/profile')) {
        window.location.href =
            role === 'ADMIN'
                ? '/admin/dashboard'
                : '/librarian/dashboard';
    }
    if (role && role !== 'MEMBER' && path.startsWith('/notifications')) {
        window.location.href = role === 'ADMIN'
            ? '/admin/dashboard'
            : '/librarian/dashboard';
        return;
    }
    if (role === 'MEMBER' && (
        path.startsWith('/dashboard') ||
        path.startsWith('/admin') ||
        path.startsWith('/librarian') ||
        path.startsWith('/members') ||
        path.startsWith('/reports') ||
        path.startsWith('/users') ||
        path.startsWith('/staff-activity') ||
        path === '/books/new' ||
        /^\/books\/\d+\/edit$/.test(path)
    )) {
        window.location.href = '/';
        return;
    }

    if (role === 'LIBRARIAN' && (
        path.startsWith('/admin') ||
        path.startsWith('/reports') ||
        path.startsWith('/users') ||
        path.startsWith('/staff-activity')
    )) {
        window.location.href = '/librarian/dashboard';
        return;
    }

    document.querySelectorAll('[data-role]').forEach((element) => {
        const allowedRoles = element.dataset.role
            .split(',')
            .map((item) => item.trim().toUpperCase());
        if (!role || !allowedRoles.includes(role)) {
            element.classList.add('d-none');
        }
    });
}

/**
 * Persists and toggles between light and dark themes.
 */
function initThemeToggle() {
    const toggleBtn = document.getElementById('themeToggleBtn');
    const toggleIcon = document.getElementById('themeToggleIcon');
    if (!toggleBtn || !toggleIcon) {
        return;
    }

    const savedTheme = localStorage.getItem('lib-theme') || 'light';
    applyTheme(savedTheme, toggleIcon);

    toggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
        const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme, toggleIcon);
        localStorage.setItem('lib-theme', nextTheme);
    });
}

function applyTheme(theme, iconElement) {
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        iconElement.classList.remove('bi-sun-fill');
        iconElement.classList.add('bi-moon-stars-fill');
    } else {
        document.documentElement.removeAttribute('data-theme');
        iconElement.classList.remove('bi-moon-stars-fill');
        iconElement.classList.add('bi-sun-fill');
    }
}

/**
 * Updates navbar/topbar user state and binds all Logout triggers.
 */
function initAuthUi() {
    const session = window.LibAuth?.getSession();

    const navLoginBtn = document.getElementById('navLoginBtn');
    const navRegisterBtn = document.getElementById('navRegisterBtn');
    const navLogoutBtn = document.getElementById('navLogoutBtn');
    const navUserBadge = document.getElementById('navUserBadge');
    const navUserName = document.getElementById('navUserName');

    if (session) {
        if (navLoginBtn) navLoginBtn.classList.add('d-none');
        if (navRegisterBtn) navRegisterBtn.classList.add('d-none');
        if (navLogoutBtn) navLogoutBtn.classList.remove('d-none');
        if (navUserBadge) {
            navUserBadge.classList.remove('d-none');
            navUserBadge.classList.add('d-inline-flex');
        }
        if (navUserName) navUserName.textContent = session.fullName || session.email;

        document.querySelectorAll('.lib-user-pill span').forEach((el) => {
            el.textContent = session.fullName || session.email;
        });
    } else {
        if (navLoginBtn) navLoginBtn.classList.remove('d-none');
        if (navRegisterBtn) navRegisterBtn.classList.remove('d-none');
        if (navLogoutBtn) navLogoutBtn.classList.add('d-none');
        if (navUserBadge) {
            navUserBadge.classList.remove('d-inline-flex');
            navUserBadge.classList.add('d-none');
        }
    }

    document.querySelectorAll('[data-logout], a[href="#logout"]').forEach((link) => {
        link.removeAttribute('data-coming-soon');
        link.addEventListener('click', (event) => {
            event.preventDefault();
            window.LibAuth?.logout(true);
        });
    });
}

/**
 * Shows a friendly toast for navigation links whose pages will be built in upcoming steps.
 */
function initComingSoonLinks() {
    const toastEl = document.getElementById('comingSoonToast');
    const toastMsgEl = document.getElementById('comingSoonToastMessage');
    if (!toastEl || !toastMsgEl || typeof bootstrap === 'undefined') {
        return;
    }

    const toast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 2600 });

    document.querySelectorAll('[data-coming-soon]').forEach((link) => {
        link.addEventListener('click', (event) => {
            const label = link.getAttribute('data-coming-soon') || 'This module';
            const href = link.getAttribute('href');
            if (href && href.startsWith('#') && href !== '#features') {
                event.preventDefault();
            }
            toastMsgEl.textContent = `${label} page will be added in the next feature step.`;
            toast.show();
        });
    });
}
