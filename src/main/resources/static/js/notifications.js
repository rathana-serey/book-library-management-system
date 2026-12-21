document.addEventListener('DOMContentLoaded', () => {
    const session = window.LibAuth?.getSession();
    const name = document.getElementById('topbarUserName');
    if (name && session) name.textContent = session.fullName || session.email || 'Member';

    document.getElementById('markAllReadBtn')
        ?.addEventListener('click', markAllNotificationsRead);
    loadNotifications();
});

async function loadNotifications() {
    const list = document.getElementById('notificationList');
    list.innerHTML = '<div class="text-center text-muted py-4">Loading notifications...</div>';
    try {
        const response = await fetch('/api/notifications/me');
        if (!response.ok) throw new Error(await notificationError(response));
        renderNotifications(await response.json());
    } catch (error) {
        list.innerHTML = `<div class="alert alert-danger mb-0">${escapeNotificationHtml(error.message)}</div>`;
    }
}

function renderNotifications(data) {
    const list = document.getElementById('notificationList');
    const notifications = data.notifications || [];
    document.getElementById('unreadCount').textContent = `${data.unreadCount || 0} unread`;

    if (!notifications.length) {
        list.innerHTML = '<div class="text-center text-muted py-5"><i class="bi bi-bell-slash fs-3 d-block mb-2"></i>You have no notifications.</div>';
        return;
    }

    list.innerHTML = notifications.map((item) => `
        <article class="border rounded-3 p-3 mb-2 ${item.read ? 'bg-body' : 'bg-primary-subtle'}">
            <div class="d-flex justify-content-between align-items-start gap-3">
                <div class="flex-grow-1">
                    <div class="d-flex align-items-center gap-2 mb-1">
                        <span class="badge text-bg-${notificationTypeColor(item.type)}">${escapeNotificationHtml(item.type.replaceAll('_', ' '))}</span>
                        ${item.read ? '' : '<span class="badge text-bg-primary">New</span>'}
                    </div>
                    <h3 class="h6 fw-bold mb-1">${escapeNotificationHtml(item.title)}</h3>
                    <p class="mb-1">${escapeNotificationHtml(item.message)}</p>
                    <small class="text-muted">${formatNotificationDate(item.createdAt)}</small>
                    ${item.link ? `<div class="mt-2"><a href="${escapeNotificationHtml(item.link)}" onclick="openNotificationLink(event, ${item.id}, '${escapeNotificationHtml(item.link)}')">View details</a></div>` : ''}
                </div>
                ${item.read ? '' : `<button type="button" class="btn btn-sm btn-outline-secondary text-nowrap" onclick="markNotificationRead(${item.id})">Mark read</button>`}
            </div>
        </article>
    `).join('');
}

function notificationTypeColor(type) {
    if (type === 'OVERDUE') return 'danger';
    if (type === 'HOLD_READY') return 'success';
    return 'warning';
}

async function markNotificationRead(id) {
    try {
        const response = await fetch(`/api/notifications/me/${id}/read`, { method: 'PATCH' });
        if (!response.ok) throw new Error(await notificationError(response));
        renderNotifications(await response.json());
    } catch (error) {
        showNotificationAlert(error.message, 'danger');
    }
}

async function markAllNotificationsRead() {
    try {
        const response = await fetch('/api/notifications/me/read-all', { method: 'POST' });
        if (!response.ok) throw new Error(await notificationError(response));
        renderNotifications(await response.json());
        showNotificationAlert('All notifications marked as read.', 'success');
    } catch (error) {
        showNotificationAlert(error.message, 'danger');
    }
}

async function openNotificationLink(event, id, link) {
    event.preventDefault();
    await markNotificationRead(id);
    window.location.href = link;
}

async function notificationError(response) {
    const body = await response.json().catch(() => ({}));
    return body.message || 'Could not load notifications. Please sign in again.';
}

function showNotificationAlert(message, type) {
    const alert = document.getElementById('notificationAlert');
    alert.className = `alert alert-${type}`;
    alert.textContent = message;
}

function formatNotificationDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function escapeNotificationHtml(value) {
    const node = document.createElement('div');
    node.textContent = value ?? '';
    return node.innerHTML;
}
