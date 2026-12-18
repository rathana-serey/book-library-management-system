const DASHBOARD_API = '/api/dashboard';
const BORROWINGS_API = '/api/borrowings';

document.addEventListener('DOMContentLoaded', async () => {
    initHeaderInfo();
    await Promise.all([loadDashboardSummary(), loadRecentBorrowingsAndStats()]);
});

function initHeaderInfo() {
    const todayLabel = document.getElementById('todayDateLabel');
    if (todayLabel) {
        todayLabel.textContent = new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    const session = window.LibAuth?.getSession();
    const greetingEl = document.getElementById('dashboardGreeting');
    if (session?.fullName && greetingEl) {
        greetingEl.textContent = `Welcome back, ${session.fullName}! Here's the overview of your library.`;
    }
}

async function loadDashboardSummary() {
    try {
        const response = await fetch(DASHBOARD_API);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to load dashboard summary.');
        }

        const data = await response.json();
        document.getElementById('kpiTotalBooks').textContent = formatNumber(data.totalBooks);
        document.getElementById('kpiTotalMembers').textContent = formatNumber(data.totalMembers);
        document.getElementById('kpiActiveBorrowings').textContent = formatNumber(data.activeBorrowings);
        document.getElementById('kpiOverdueBooks').textContent = formatNumber(data.overdueBooks);
        document.getElementById('kpiUnpaidFineAmount').textContent = formatCurrency(data.unpaidFineAmount);
    } catch (error) {
        showPageAlert(error.message || 'Could not load dashboard metrics.', 'danger');
    }
}

async function loadRecentBorrowingsAndStats() {
    const tbody = document.getElementById('recentBorrowingsBody');
    const chartContainer = document.getElementById('monthlyChartContainer');

    try {
        const response = await fetch(BORROWINGS_API);
        if (!response.ok) {
            throw new Error('Could not load borrowing records.');
        }

        const borrowings = await response.json();
        renderRecentBorrowings(borrowings, tbody);
        renderMonthlyChart(borrowings, chartContainer);
    } catch {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4 text-muted">
                    Unable to load recent borrowings.
                </td>
            </tr>`;
        chartContainer.innerHTML = `
            <div class="text-center text-muted small my-auto">Unable to load statistics.</div>`;
    }
}

function renderRecentBorrowings(borrowings, tbody) {
    if (!Array.isArray(borrowings) || borrowings.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4 text-muted">
                    No borrowings recorded yet.
                </td>
            </tr>`;
        return;
    }

    const recent = [...borrowings]
        .sort((a, b) => (b.id || 0) - (a.id || 0))
        .slice(0, 5);

    const todayStr = getTodayDateString();

    tbody.innerHTML = recent.map((item, idx) => {
        const isOverdue = item.status === 'OVERDUE' ||
            (item.status === 'BORROWED' && item.dueDate && item.dueDate < todayStr);
        const displayStatus = isOverdue ? 'OVERDUE' : item.status;

        return `
            <tr>
                <td class="text-muted">${idx + 1}</td>
                <td class="fw-medium">${escapeHtml(item.memberName)}</td>
                <td>
                    <a href="/borrowings/${item.id}" class="text-decoration-none">
                        ${escapeHtml(item.bookTitle)}
                    </a>
                </td>
                <td class="small text-muted">${formatDate(item.borrowingDate)}</td>
                <td class="small text-muted">${formatDate(item.dueDate)}</td>
                <td class="text-center">${renderStatusBadge(displayStatus)}</td>
            </tr>`;
    }).join('');
}

function renderMonthlyChart(borrowings, container) {
    const now = new Date();
    const months = [];

    for (let offset = 3; offset >= 0; offset--) {
        const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        months.push({
            key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
            label: d.toLocaleDateString('en-US', { month: 'short' }),
            count: 0
        });
    }

    if (Array.isArray(borrowings)) {
        borrowings.forEach((b) => {
            if (!b.borrowingDate) return;
            const monthKey = String(b.borrowingDate).slice(0, 7);
            const bucket = months.find((m) => m.key === monthKey);
            if (bucket) {
                bucket.count += 1;
            }
        });
    }

    const maxCount = Math.max(...months.map((m) => m.count), 1);
    const totalCount = months.reduce((sum, month) => sum + month.count, 0);

    container.innerHTML = `
        ${totalCount === 0 ? `
            <div class="text-center text-muted small mb-2">No borrowing data in the last 4 months</div>
        ` : ''}
        <div class="lib-chart-bars">
            ${months.map((m) => {
                const heightPct = m.count === 0 ? 4 : Math.max(12, Math.round((m.count / maxCount) * 100));
                return `
                    <div class="lib-chart-col">
                        <div class="lib-chart-value">${m.count}</div>
                        <div class="lib-chart-track">
                            <div class="lib-chart-bar ${m.count === 0 ? 'lib-chart-bar-empty' : ''}"
                                 style="height: ${heightPct}%;"
                                 title="${m.label}: ${m.count} borrowings"></div>
                        </div>
                        <div class="lib-chart-label">${m.label}</div>
                    </div>`;
            }).join('')}
        </div>`;
}

function renderStatusBadge(status) {
    if (status === 'RETURNED') {
        return `<span class="lib-stock-badge lib-stock-ok">Returned</span>`;
    }
    if (status === 'OVERDUE') {
        return `<span class="lib-stock-badge lib-stock-empty">Overdue</span>`;
    }
    return `<span class="lib-stock-badge lib-status-borrowed">Borrowed</span>`;
}

function getTodayDateString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function showPageAlert(message, type = 'danger') {
    const alertEl = document.getElementById('pageAlert');
    const msgEl = document.getElementById('pageAlertMessage');
    alertEl.className = `alert alert-${type} d-flex align-items-center justify-content-between mb-3`;
    msgEl.textContent = message;
}

function hidePageAlert() {
    document.getElementById('pageAlert').classList.add('d-none');
}

function formatNumber(value) {
    const num = Number(value ?? 0);
    return Number.isNaN(num) ? '0' : num.toLocaleString('en-US');
}

function formatCurrency(value) {
    const num = Number(value ?? 0);
    return Number.isNaN(num) ? '$0.00' : `$${num.toFixed(2)}`;
}

function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value + 'T00:00:00');
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}
