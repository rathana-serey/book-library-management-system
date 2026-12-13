document.addEventListener('DOMContentLoaded', () => {
    initPasswordToggles();
    initAuthFlashAlert();

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLoginSubmit);
    }

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegisterSubmit);
    }
});

/**
 * Toggles password input visibility on eye button click.
 */
function initPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-toggle-password');
            const input = document.getElementById(targetId);
            const icon = btn.querySelector('i');
            if (!input || !icon) return;

            const isHidden = input.type === 'password';
            input.type = isHidden ? 'text' : 'password';
            icon.classList.toggle('bi-eye-slash', !isHidden);
            icon.classList.toggle('bi-eye', isHidden);
            btn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
        });
    });
}

/**
 * Displays any flash message saved before redirecting to /login and pre-fills email if present.
 */
function initAuthFlashAlert() {
    const flashRaw = sessionStorage.getItem('libAuthFlash');
    if (flashRaw) {
        sessionStorage.removeItem('libAuthFlash');
        try {
            const flash = JSON.parse(flashRaw);
            showAuthAlert(flash.message, flash.type || 'success');
        } catch {
            showAuthAlert(flashRaw, 'success');
        }
    }

    const registeredEmail = sessionStorage.getItem('libRegisteredEmail');
    const loginEmailInput = document.getElementById('loginEmail');
    if (registeredEmail && loginEmailInput) {
        sessionStorage.removeItem('libRegisteredEmail');
        loginEmailInput.value = registeredEmail;
    }
}

async function handleLoginSubmit(event) {
    event.preventDefault();
    hideAuthAlert();
    clearFieldError('loginEmail');
    clearFieldError('loginPassword');

    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const rememberMe = document.getElementById('rememberMe')?.checked ?? true;

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    let hasError = false;
    if (!email || !emailInput.checkValidity()) {
        setFieldError('loginEmail', 'loginEmailFeedback', 'Please enter a valid email address.');
        hasError = true;
    }
    if (!password) {
        setFieldError('loginPassword', 'loginPasswordFeedback', 'Password is required.');
        hasError = true;
    }
    if (hasError) return;

    const submitBtn = document.getElementById('loginSubmitBtn');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in...';

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!response.ok) {
            const err = await parseAuthError(response, 'Invalid email or password.');
            if (err.fieldErrors) {
                if (err.fieldErrors.email) {
                    setFieldError('loginEmail', 'loginEmailFeedback', err.fieldErrors.email);
                }
                if (err.fieldErrors.password) {
                    setFieldError('loginPassword', 'loginPasswordFeedback', err.fieldErrors.password);
                }
            } else {
                showAuthAlert(err.message, 'danger');
            }
            return;
        }

        const data = await response.json();
        if (window.LibAuth) {
            window.LibAuth.setSession(data, rememberMe);
        }

// Redirect user based on their role
const role = data.role?.toUpperCase();

let redirectUrl;

switch (role) {
    case 'ADMIN':
        redirectUrl = '/admin/dashboard';
        break;

    case 'LIBRARIAN':
        redirectUrl = '/librarian/dashboard';
        break;

    case 'MEMBER':
        redirectUrl = '/borrowings';
        break;

    default:
        showAuthAlert('Invalid user role. Please contact the administrator.', 'danger');
        return;
}

window.location.href = redirectUrl;
    } catch {
        showAuthAlert('Network error. Please make sure the server is running.', 'danger');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

async function handleRegisterSubmit(event) {
    event.preventDefault();
    hideAuthAlert();
    ['registerFullName', 'registerEmail', 'registerPassword', 'registerConfirmPassword']
        .forEach(clearFieldError);

    const fullNameInput = document.getElementById('registerFullName');
    const emailInput = document.getElementById('registerEmail');
    const passwordInput = document.getElementById('registerPassword');
    const confirmInput = document.getElementById('registerConfirmPassword');

    const fullName = fullNameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    let hasError = false;
    if (!fullName) {
        setFieldError('registerFullName', 'registerFullNameFeedback', 'Full name is required.');
        hasError = true;
    }
    if (!email || !emailInput.checkValidity()) {
        setFieldError('registerEmail', 'registerEmailFeedback', 'Please enter a valid email address.');
        hasError = true;
    }
    if (!password || password.length < 6) {
        setFieldError('registerPassword', 'registerPasswordFeedback', 'Password must be at least 6 characters.');
        hasError = true;
    }
    if (confirmPassword !== password) {
        setFieldError('registerConfirmPassword', 'registerConfirmPasswordFeedback', 'Passwords do not match.');
        hasError = true;
    }
    if (hasError) return;

    const submitBtn = document.getElementById('registerSubmitBtn');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullName, email, password })
        });

        if (!response.ok) {
            const err = await parseAuthError(response, 'Could not create account.');
            if (err.fieldErrors) {
                if (err.fieldErrors.fullName) {
                    setFieldError('registerFullName', 'registerFullNameFeedback', err.fieldErrors.fullName);
                }
                if (err.fieldErrors.email) {
                    setFieldError('registerEmail', 'registerEmailFeedback', err.fieldErrors.email);
                }
                if (err.fieldErrors.password) {
                    setFieldError('registerPassword', 'registerPasswordFeedback', err.fieldErrors.password);
                }
            } else {
                showAuthAlert(err.message, 'danger');
            }
            return;
        }

        sessionStorage.setItem('libRegisteredEmail', email);
        sessionStorage.setItem('libAuthFlash', JSON.stringify({
            type: 'success',
            message: 'Account created successfully! Please log in to continue.'
        }));
        window.location.href = '/login';
    } catch {
        showAuthAlert('Network error. Please make sure the server is running.', 'danger');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

/**
 * Supports both JSON error responses ({ message } / { errors }) and plain text bodies.
 */
async function parseAuthError(response, fallbackMessage) {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
        const data = await response.json().catch(() => ({}));
        if (data.errors && typeof data.errors === 'object') {
            return { fieldErrors: data.errors, message: fallbackMessage };
        }
        return { message: data.message || data.error || fallbackMessage };
    }

    const text = (await response.text().catch(() => '')).trim();
    return { message: text || fallbackMessage };
}

function getSafeNextUrl() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//') && next !== '/login' && next !== '/register') {
        return next;
    }
    return '/';
}

function setFieldError(inputId, feedbackId, message) {
    const input = document.getElementById(inputId);
    const feedback = document.getElementById(feedbackId);
    if (input) {
        input.classList.add('is-invalid');
        const wrapper = input.closest('.lib-password-field');
        if (wrapper) wrapper.classList.add('has-invalid');
    }
    if (feedback && message) {
        feedback.textContent = message;
    }
}

function clearFieldError(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.classList.remove('is-invalid');
    const wrapper = input.closest('.lib-password-field');
    if (wrapper) wrapper.classList.remove('has-invalid');
}

function showAuthAlert(message, type = 'danger') {
    const alertEl = document.getElementById('authAlert');
    if (!alertEl) return;
    alertEl.className = `alert alert-${type} py-2 small mb-3`;
    alertEl.textContent = message;
}

function hideAuthAlert() {
    const alertEl = document.getElementById('authAlert');
    if (!alertEl) return;
    alertEl.classList.add('d-none');
    alertEl.textContent = '';
}
