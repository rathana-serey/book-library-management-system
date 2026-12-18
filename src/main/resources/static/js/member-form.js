const MEMBERS_API = '/api/members';

document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('memberForm');
    const memberId = form.getAttribute('data-member-id');

    if (memberId) {
        await loadMemberForEdit(memberId);
    }

    form.addEventListener('submit', (event) => handleSubmit(event, memberId));
});

async function loadMemberForEdit(memberId) {
    try {
        const response = await fetch(`${MEMBERS_API}/${memberId}`);
        if (!response.ok) {
            throw new Error('Member not found.');
        }

        const member = await response.json();
        document.getElementById('fullName').value = member.fullName || '';
        document.getElementById('email').value = member.email || '';
        document.getElementById('phone').value = member.phone || '';
        document.getElementById('address').value = member.address || '';

        const metaRow = document.getElementById('editMetaRow');
        metaRow.classList.remove('d-none');
        metaRow.classList.add('d-flex');
        document.getElementById('metaMemberCode').textContent = member.memberCode || '—';
        document.getElementById('metaMembershipDate').textContent = member.membershipDate || '—';

        const statusBadge = document.getElementById('metaStatusBadge');
        statusBadge.textContent = member.status || 'ACTIVE';
        statusBadge.className = 'lib-stock-badge ' + (
            member.status === 'SUSPENDED'
                ? 'lib-status-suspended'
                : member.status === 'INACTIVE'
                    ? 'lib-status-inactive'
                    : 'lib-stock-ok'
        );
    } catch (error) {
        showFormError(error.message || 'Could not load member.');
    }
}

async function handleSubmit(event, memberId) {
    event.preventDefault();
    clearValidation();

    const fullNameInput = document.getElementById('fullName');
    const emailInput = document.getElementById('email');
    const fullName = fullNameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = document.getElementById('phone').value.trim();
    const address = document.getElementById('address').value.trim();

    let hasError = false;
    if (!fullName) {
        fullNameInput.classList.add('is-invalid');
        hasError = true;
    }
    if (!email || !emailInput.checkValidity()) {
        emailInput.classList.add('is-invalid');
        hasError = true;
    }
    if (hasError) {
        return;
    }

    const isEdit = Boolean(memberId);
    const url = isEdit ? `${MEMBERS_API}/${memberId}` : MEMBERS_API;
    const method = isEdit ? 'PUT' : 'POST';

    const saveBtn = document.getElementById('saveMemberBtn');
    saveBtn.disabled = true;

    try {
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fullName,
                email,
                phone: phone || null,
                address: address || null
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            showFormError(errorData.message || errorData.error || 'Could not save member (check if email already exists).');
            return;
        }

        sessionStorage.setItem(
            'memberFlashMessage',
            isEdit ? 'Member updated successfully.' : 'Member created successfully.'
        );
        window.location.href = '/members';
    } catch (error) {
        showFormError('Network error. Please make sure the server is running.');
    } finally {
        saveBtn.disabled = false;
    }
}

function clearValidation() {
    document.getElementById('fullName').classList.remove('is-invalid');
    document.getElementById('email').classList.remove('is-invalid');
    const alertEl = document.getElementById('formErrorAlert');
    alertEl.classList.add('d-none');
    alertEl.textContent = '';
}

function showFormError(message) {
    const alertEl = document.getElementById('formErrorAlert');
    alertEl.textContent = message;
    alertEl.classList.remove('d-none');
}