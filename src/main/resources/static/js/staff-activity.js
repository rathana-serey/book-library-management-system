document.addEventListener('DOMContentLoaded', () => {
    const session = window.LibAuth?.getSession();
    const name = document.getElementById('topbarUserName');
    if (name && session) name.textContent = session.fullName || session.email || 'Admin';
    document.getElementById('refreshActivityBtn')?.addEventListener('click', loadStaffActivity);
    loadStaffActivity();
});

async function loadStaffActivity() {
    const tbody = document.getElementById('staffActivityBody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-5">Loading activity...</td></tr>';
    try {
        const response = await fetch('/api/staff-activity');
        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.message || 'Could not load staff activity.');
        }
        const activities = await response.json();
        if (!activities.length) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-5">No staff actions have been recorded yet.</td></tr>';
            return;
        }
        tbody.innerHTML = activities.map((activity) => `
            <tr>
                <td class="text-nowrap">${formatActivityDate(activity.occurredAt)}</td>
                <td><div class="fw-semibold">${escapeActivity(activity.actorEmail)}</div>
                    <span class="badge text-bg-secondary">${escapeActivity(activity.actorRole)}</span></td>
                <td><span class="badge text-bg-primary">${escapeActivity(activity.action.replaceAll('_', ' '))}</span></td>
                <td>${escapeActivity(activity.targetType)} #${activity.targetId}</td>
                <td>${escapeActivity(activity.summary)}</td>
            </tr>`).join('');
    } catch (error) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-danger py-5">${escapeActivity(error.message)}</td></tr>`;
    }
}

function formatActivityDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function escapeActivity(value) {
    const node = document.createElement('div');
    node.textContent = value ?? '';
    return node.innerHTML;
}
