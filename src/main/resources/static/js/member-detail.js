const MEMBERS_API = '/api/members';

document.addEventListener('DOMContentLoaded', loadMemberDetail);

async function loadMemberDetail() {
    const card = document.getElementById('memberDetailCard');
    const memberId = card.getAttribute('data-member-id');

    try {
        const response = await fetch(`${MEMBERS_API}/${memberId}`);
        if (!response.ok) {
            throw new Error('Member not found.');
        }

        const member = await response.json();
        const badgeClass = member.status === 'SUSPENDED'
            ? 'lib-status-suspended'
            : member.status === 'INACTIVE'
                ? 'lib-status-inactive'
                : 'lib-stock-ok';

        card.innerHTML = `
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 pb-3 mb-4 border-bottom lib-panel-border">
                <div class="d-flex align-items-center gap-3">
                    <div class="lib-page-icon" aria-hidden="true">
                        <i class="bi bi-person"></i>
                    </div>
                    <div>
                        <h2 class="h4 fw-bold mb-0">${escapeHtml(member.fullName)}</h2>
                        <div class="small text-muted">${escapeHtml(member.memberCode)}</div>
                    </div>
                </div>
                <span class="lib-stock-badge ${badgeClass}">${escapeHtml(member.status)}</span>
            </div>

            <div class="row g-4">
                <div class="col-md-6">
                    <div class="lib-detail-label">Email Address</div>
                    <div class="lib-detail-value">${escapeHtml(member.email)}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Phone Number</div>
                    <div class="lib-detail-value">${member.phone ? escapeHtml(member.phone) : '—'}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Membership Date</div>
                    <div class="lib-detail-value">${formatDate(member.membershipDate)}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Address</div>
                    <div class="lib-detail-value">${member.address ? escapeHtml(member.address) : '—'}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Created At</div>
                    <div class="lib-detail-value text-muted">${formatDateTime(member.createdAt)}</div>
                </div>
                <div class="col-md-6">
                    <div class="lib-detail-label">Last Updated</div>
                    <div class="lib-detail-value text-muted">${formatDateTime(member.updatedAt)}</div>
                </div>
            </div>
        `;
    } catch (error) {
        card.classList.add('d-none');
        const alertEl = document.getElementById('detailErrorAlert');
        alertEl.textContent = error.message || 'Could not load member details.';
        alertEl.classList.remove('d-none');
    }
}

function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value + 'T00:00:00');
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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