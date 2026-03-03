document.addEventListener('DOMContentLoaded', () => {
    const storedData = localStorage.getItem('erp_production_data');
    if (!storedData) {
        document.querySelector('.glass-panel.p-6').style.display = 'none';
        document.getElementById('no-data-warning-daily').style.display = 'block';
        return;
    }

    const data = JSON.parse(storedData);
    const tbody = document.getElementById('daily-table-body');
    const fmt = new Intl.NumberFormat('en-US');

    // Extract unique months for the dropdown
    const availableMonths = new Set();
    data.forEach(row => {
        if (row.month && row.month !== 'Unknown') {
            availableMonths.add(row.month);
        }
    });

    // Populate month filter dropdown
    const monthFilter = document.getElementById('monthFilter-daily');
    if (monthFilter) {
        // Sort months chronologically if possible, or alphabetically
        const monthOrder = {
            "January": 1, "February": 2, "March": 3, "April": 4,
            "May": 5, "June": 6, "July": 7, "August": 8,
            "September": 9, "October": 10, "November": 11, "December": 12
        };
        const sortedAvailableMonths = Array.from(availableMonths).sort((a, b) => (monthOrder[a] || 99) - (monthOrder[b] || 99));

        sortedAvailableMonths.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            monthFilter.appendChild(opt);
        });
        if (sortedAvailableMonths.length > 0) {
            monthFilter.value = sortedAvailableMonths[sortedAvailableMonths.length - 1];
        }
    }

    // Build rows: each row = one model on one day
    const rows = [];
    data.forEach(row => {
        let date = row.date || row.day || 'Unknown';
        if (date === 'Unknown') return;

        rows.push({
            date: date,
            month: row.month || 'Unknown',
            model: row.item || 'Unknown Model',
            target: row.target || 0,
            achievement: row.achievement || 0,
        });
    });

    // Sort by date asc, then model name asc
    rows.sort((a, b) => {
        const dateDiff = new Date(a.date) - new Date(b.date);
        if (dateDiff !== 0) return dateDiff;
        return a.model.localeCompare(b.model);
    });

    const renderTable = (filterText = '', filterMonth = 'all') => {
        tbody.innerHTML = '';
        const lowerFilter = filterText.toLowerCase();

        rows.forEach(row => {
            // Filter by month
            if (filterMonth !== 'all' && row.month !== filterMonth) return;

            // Filter by date OR model name
            if (lowerFilter && !row.date.toLowerCase().includes(lowerFilter) && !row.model.toLowerCase().includes(lowerFilter)) return;

            const target = row.target;
            const achievement = row.achievement;
            const diff = achievement - target;
            const pct = target > 0 ? ((achievement / target) * 100).toFixed(1) : 0;

            let statusBadge = '';
            let rowBgClass = '';

            if (achievement >= target) {
                statusBadge = '<span class="px-3 py-1 bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 rounded-full text-xs font-bold border border-green-200 dark:border-green-800 shadow-sm">Achieved</span>';
                if (achievement > target) rowBgClass = 'bg-green-50/50 dark:bg-green-900/20 hover:bg-green-100/60 dark:hover:bg-green-900/40';
            } else {
                statusBadge = '<span class="px-3 py-1 bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400 rounded-full text-xs font-bold border border-red-200 dark:border-red-800 shadow-sm">Not Achieved</span>';
                rowBgClass = 'bg-red-50/50 dark:bg-red-900/20 hover:bg-red-100/60 dark:hover:bg-red-900/40';
            }

            const tr = document.createElement('tr');
            tr.className = `transition-colors duration-300 ${rowBgClass || 'hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20'}`;
            tr.innerHTML = `
                <td class="p-4 font-medium whitespace-nowrap">${row.date}</td>
                <td class="p-4 text-sm text-gray-700 dark:text-gray-300">${row.model}</td>
                <td class="p-4 text-center text-gray-600 dark:text-gray-300">${fmt.format(target)}</td>
                <td class="p-4 text-center font-bold text-gray-800 dark:text-gray-100">${fmt.format(achievement)}</td>
                <td class="p-4 text-center font-semibold ${diff >= 0 ? 'text-green-600' : 'text-red-500'}">
                    ${diff > 0 ? '+' : ''}${fmt.format(diff)}
                </td>
                <td class="p-4 text-center font-semibold text-gray-700 dark:text-gray-200">${pct}%</td>
                <td class="p-4 text-center">${statusBadge}</td>
            `;
            tbody.appendChild(tr);
        });
    };

    const defaultMonth = monthFilter ? monthFilter.value : 'all';
    renderTable('', defaultMonth);

    const dateFilter = document.getElementById('dateFilter');
    if (dateFilter) {
        dateFilter.addEventListener('input', () => {
            renderTable(dateFilter.value, monthFilter ? monthFilter.value : 'all');
        });
    }

    if (monthFilter) {
        monthFilter.addEventListener('change', () => {
            renderTable(dateFilter ? dateFilter.value : '', monthFilter.value);
        });
    }
});
