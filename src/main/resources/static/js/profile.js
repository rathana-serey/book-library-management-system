const MEMBER_API = '/api/members/me';

document.addEventListener('DOMContentLoaded', loadProfile);

async function loadProfile() {
    const loading = document.getElementById('profileLoading');
    const content = document.getElementById('profileContent');
    const error = document.getElementById('profileError');

    try {
        const response = await fetch(MEMBER_API);

        if (!response.ok) {
            throw new Error('Could not load your profile.');
        }

        const profile = await response.json();
        const session = window.LibAuth?.getSession();
        const fullName = profile.fullName || session?.fullName || 'Member';
        const memberCode = profile.memberCode || '—';
        const status = profile.status || 'ACTIVE';
        const membershipDate = formatDate(profile.membershipDate);

        setText('profileNameBanner', fullName);
        setText('profileFullName', fullName);
        setText('topbarMemberName', `Welcome, ${fullName}`);
        setText('profileCodeBadge', `Member Code: ${memberCode}`);
        setText('profileMemberCode', memberCode);
        setText('profileEmail', profile.email || session?.email || '—');
        setText('profilePhone', profile.phone || '—');
        setText('profileAddress', profile.address || '—');
        setText('profileRole', 'MEMBER');
        setText('profileMembershipDate', membershipDate);
        setText('profileMemberSince', membershipDate);
        setText('profileAvatarInitials', getInitials(fullName));

        const isActive = status.toUpperCase() === 'ACTIVE';
        setStatusBadge(isActive);

        loading.classList.add('d-none');
        content.classList.remove('d-none');

    } catch (err) {
        loading.classList.add('d-none');
        error.textContent = err.message || 'Could not load profile.';
        error.classList.remove('d-none');
    }
}

function formatDate(value) {
    if (!value) return '—';

    const date = new Date(value + 'T00:00:00');

    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    }
}

function getInitials(fullName) {
    return fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join('') || 'M';
}

function setStatusBadge(isActive) {
    const statusBadge = document.getElementById('profileStatusBadge');
    const accountStatus = document.getElementById('profileAccountStatus');

    if (isActive) {
        statusBadge.innerHTML =
            '<i class="bi bi-check-circle-fill"></i><span>Active Member</span>';
        statusBadge.className = 'lib-profile-status-badge';
        accountStatus.className = 'lib-profile-active-badge';
        accountStatus.innerHTML =
            '<i class="bi bi-check-circle-fill"></i> Active';
    } else {
        statusBadge.innerHTML =
            '<i class="bi bi-exclamation-circle-fill"></i><span>Inactive Member</span>';
        statusBadge.className = 'lib-profile-status-badge lib-profile-status-inactive';
        accountStatus.className = 'lib-profile-active-badge lib-profile-status-inactive';
        accountStatus.innerHTML =
            '<i class="bi bi-exclamation-circle-fill"></i> Inactive';
    }
}