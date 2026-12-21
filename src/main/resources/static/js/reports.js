const REPORTS_API = '/api/reports';

let bookOverviewChart = null;
let borrowingTrendChart = null;

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('dateFilter').addEventListener('change', loadReports);
    document.getElementById('exportPdfBtn').addEventListener('click', exportReportPdf);
    loadReports();
});

function exportReportPdf() {
    window.LibToast.success('PDF export opened.');
    window.setTimeout(() => window.print(), 150);
}

async function loadReports() {
    hideError();
    const dateParams = getDateParams();

    try {
        const [summary, books, borrowings, fines, topBooks, memberActivity] =
            await Promise.all([
                fetchJson(`${REPORTS_API}/summary${dateParams}`),
                fetchJson(`${REPORTS_API}/books`),
                fetchJson(`${REPORTS_API}/borrowings${dateParams}`),
                fetchJson(`${REPORTS_API}/fines${dateParams}`),
                fetchJson(`${REPORTS_API}/top-books${withLimit(dateParams, 5)}`),
                fetchJson(`${REPORTS_API}/member-activity${withLimit(dateParams, 5)}`)
            ]);

        renderSummary(summary, fines);
        renderBookOverview(books);
        renderBorrowingTrend(borrowings);
        renderTopBooks(topBooks);
        renderMemberActivity(memberActivity);
    } catch (error) {
        showError(error.message || 'Could not load report data.');
    }

    function withLimit(dateParams, limit) {
        return `${dateParams || '?'}${dateParams ? '&' : ''}limit=${limit}`;
    }
}

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || 'Failed to load report data.');
    }
    return response.json();
}

function getDateParams() {
    const value = document.getElementById('dateFilter').value;
    if (value === 'all') return '';

    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - Number(value));

    return `?startDate=${formatDateInput(start)}&endDate=${formatDateInput(end)}`;
}

function formatDateInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function renderSummary(summary, fines) {
    document.getElementById('statTotalBooks').textContent =
        formatNumber(summary.totalBooks);
    document.getElementById('statTotalMembers').textContent =
        formatNumber(summary.totalMembers);
    document.getElementById('statTotalBorrowings').textContent =
        formatNumber(summary.totalBorrowings);
    document.getElementById('statCurrentlyOverdue').textContent =
        formatNumber(summary.currentlyOverdue);
    document.getElementById('statTotalFines').textContent =
        formatCurrency(fines.totalAmount);
}

function renderBookOverview(data) {
    const values = [
        Number(data.availableCopies || 0),
        Number(data.borrowedCopies || 0),
        Number(data.reservedCopies || 0)
    ];
    const labels = ['Available', 'Borrowed', 'Reserved'];
    const colors = ['#2563eb', '#f59e0b', '#22c55e'];
    const total = values.reduce((sum, value) => sum + value, 0);

    document.getElementById('bookOverviewLegend').innerHTML =
        labels.map((label, index) => {
            const percent = total === 0
                ? 0
                : Math.round((values[index] / total) * 100);
            return `
                <span class="report-chart-legend-item">
                    <span class="report-chart-dot" style="background:${colors[index]}"></span>
                    ${label}: ${values[index]} (${percent}%)
                </span>`;
        }).join('');

    if (bookOverviewChart) bookOverviewChart.destroy();
    bookOverviewChart = new Chart(
        document.getElementById('bookOverviewChart'),
        {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '68%',
                plugins: {
                    legend: { display: false }
                }
            }
        }
    );
}

function renderBorrowingTrend(items) {
    const labels = items.map((item) => formatPeriod(item.period));
    const values = items.map((item) => Number(item.count || 0));

    if (borrowingTrendChart) borrowingTrendChart.destroy();
    borrowingTrendChart = new Chart(
        document.getElementById('borrowingTrendChart'),
        {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Borrowings',
                    data: values,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.12)',
                    pointBackgroundColor: '#2563eb',
                    fill: true,
                    tension: 0.35
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { precision: 0 }
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        }
    );
}

function renderTopBooks(items) {
    const tbody = document.getElementById('topBooksTableBody');
    if (!items.length) {
        tbody.innerHTML = emptyRow(3, 'No borrowing records found.');
        return;
    }
    tbody.innerHTML = items.map((item, index) => `
        <tr>
            <td class="text-muted">${index + 1}</td>
            <td>
                <div class="d-flex align-items-center gap-2">
                    ${renderCover(item.coverImageUrl, item.title)}
                    <span class="fw-semibold">${escapeHtml(item.title)}</span>
                </div>
            </td>
            <td class="text-end fw-semibold">${formatNumber(item.borrowCount)}</td>
        </tr>`).join('');
}

function renderMemberActivity(items) {
    const tbody = document.getElementById('memberActivityTableBody');
    if (!items.length) {
        tbody.innerHTML = emptyRow(4, 'No member activity found.');
        return;
    }
    tbody.innerHTML = items.map((item, index) => `
        <tr>
            <td class="text-muted">${index + 1}</td>
            <td class="fw-semibold">${escapeHtml(item.fullName)}</td>
            <td class="text-end fw-semibold">${formatNumber(item.borrowCount)}</td>
            <td>${renderStatus(item.status)}</td>
        </tr>`).join('');
}

function renderCover(url, title) {
    if (!url) {
        return '<span class="report-book-placeholder"><i class="bi bi-book"></i></span>';
    }
    return `<img src="${escapeHtml(url)}" alt="${escapeHtml(title)}"
                 class="report-book-cover"
                 onerror="this.outerHTML='<span class=report-book-placeholder><i class=bi bi-book></i></span>'">`;
}

function renderStatus(status) {
    const active = status === 'ACTIVE';
    return active
        ? '<span class="lib-stock-badge lib-stock-ok">Active</span>'
        : `<span class="lib-stock-badge lib-stock-empty">${escapeHtml(status)}</span>`;
}

function emptyRow(columns, message) {
    return `<tr><td colspan="${columns}" class="text-center py-4 text-muted">${message}</td></tr>`;
}

function formatPeriod(period) {
    if (!period || !period.includes('-')) return period || '—';
    const [year, month] = period.split('-').map(Number);
    return new Date(year, month - 1, 1)
        .toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function formatNumber(value) {
    return Number(value || 0).toLocaleString('en-US');
}

function formatCurrency(value) {
    return `$${Number(value || 0).toFixed(2)}`;
}

function showError(message) {
    const alert = document.getElementById('reportError');
    alert.textContent = message;
    alert.classList.remove('d-none');
}

function hideError() {
    document.getElementById('reportError').classList.add('d-none');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML;
}
