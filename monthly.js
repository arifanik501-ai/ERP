document.addEventListener('DOMContentLoaded', () => {
    const storedData = localStorage.getItem('erp_production_data');
    if (!storedData) {
        document.getElementById('no-data-warning-monthly').style.display = 'block';
        return;
    }

    const data = JSON.parse(storedData);
    const gridEl = document.getElementById('monthly-grid');
    const fmt = new Intl.NumberFormat('en-US');

    // Month ordering
    const monthOrder = {
        "January": 1, "February": 2, "March": 3, "April": 4,
        "May": 5, "June": 6, "July": 7, "August": 8,
        "September": 9, "October": 10, "November": 11, "December": 12
    };

    // Aggregate by Month
    const monthlyMap = {};
    data.forEach(row => {
        let m = row.month || 'Unknown';
        if (m === 'Unknown') return;

        if (!monthlyMap[m]) monthlyMap[m] = {
            target: 0,
            achievement: 0,
            days: new Set(),
            rawRawData: []
        };

        monthlyMap[m].target += (row.target || 0);
        monthlyMap[m].achievement += (row.achievement || 0);
        if (row.day) monthlyMap[m].days.add(row.day);
        monthlyMap[m].rawRawData.push(row);
    });

    const sortedMonths = Object.keys(monthlyMap).sort((a, b) => monthOrder[a] - monthOrder[b]);

    // Populate month filter dropdown
    const monthFilter = document.getElementById('monthFilter-monthly');
    if (monthFilter) {
        sortedMonths.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            monthFilter.appendChild(opt);
        });
        if (sortedMonths.length > 0) {
            monthFilter.value = sortedMonths[sortedMonths.length - 1];
        }
    }

    let prevAch = 0;

    const renderGrid = (filterMonth = 'all') => {
        gridEl.innerHTML = '';
        prevAch = 0; // reset for calculating growth

        sortedMonths.forEach((month, i) => {
            if (filterMonth !== 'all' && month !== filterMonth) return;
            const d = monthlyMap[month];
            const target = d.target;
            const achievement = d.achievement;
            const pct = target > 0 ? ((achievement / target) * 100).toFixed(1) : 0;
            const avgDaily = d.days.size > 0 ? Math.round(achievement / d.days.size) : 0;

            let colorClass = 'text-gray-500';
            let icon = 'fa-chart-pie';
            let progressColor = '#4f46e5';

            if (pct >= 100) { colorClass = 'text-green-500'; icon = 'fa-award'; progressColor = '#10b981'; }
            else if (pct >= 80) { colorClass = 'text-yellow-500'; icon = 'fa-bolt'; progressColor = '#f59e0b'; }
            else { colorClass = 'text-red-500'; icon = 'fa-arrow-trend-down'; progressColor = '#ef4444'; }

            // Growth logic
            let growthStr = "N/A";
            let isGrowthPos = true;
            if (i > 0) {
                const diff = achievement - prevAch;
                const diffPct = prevAch > 0 ? ((diff / prevAch) * 100).toFixed(1) : 0;
                if (diff >= 0) { growthStr = `+${diffPct}%`; isGrowthPos = true; }
                else { growthStr = `${diffPct}%`; isGrowthPos = false; }
            }
            prevAch = achievement;

            const card = document.createElement('div');
            card.className = "glass-panel p-6 rounded-2xl cursor-pointer hover:-translate-y-2 hover:shadow-xl transition-all duration-300 relative overflow-hidden group";
            // Store stringified raw data safely for modal
            card.dataset.month = month;
            card.dataset.target = target;
            card.dataset.achievement = achievement;
            card.dataset.pct = pct;
            card.dataset.growth = growthStr;
            card.dataset.growthPos = isGrowthPos;

            // Progress bar background
            const progressW = Math.min(pct, 100);

            card.innerHTML = `
            <div class="absolute bottom-0 left-0 h-1 bg-gray-200 dark:bg-gray-800 w-full opacity-50"></div>
            <div class="absolute bottom-0 left-0 h-1 transition-all duration-1000" style="width: ${progressW}%; background-color: ${progressColor};"></div>
            
            <div class="flex justify-between items-start mb-4 relative z-10">
                <h3 class="text-xl font-bold dark:text-white">${month}</h3>
                <i class="fa-solid ${icon} ${colorClass} text-2xl opacity-75 group-hover:scale-110 transition-transform"></i>
            </div>
            
            <div class="space-y-3 relative z-10">
                <div class="flex justify-between items-center bg-white/30 dark:bg-black/10 p-2 rounded-lg">
                    <span class="text-sm text-gray-500 font-semibold">Target</span>
                    <span class="font-bold dark:text-white">${fmt.format(target)}</span>
                </div>
                <div class="flex justify-between items-center bg-white/30 dark:bg-black/10 p-2 rounded-lg">
                    <span class="text-sm text-gray-500 font-semibold">Produced</span>
                    <span class="font-bold text-gray-800 dark:text-gray-200">${fmt.format(achievement)}</span>
                </div>
                <div class="flex justify-between items-center px-1">
                    <span class="text-sm font-semibold text-gray-500">Avg Daily:</span>
                    <span class="text-sm font-bold text-primary dark:text-indigo-400">${fmt.format(avgDaily)}</span>
                </div>
            </div>

            <div class="mt-4 pt-4 border-t border-gray-200/50 dark:border-gray-700/50 flex justify-between items-center relative z-10">
                <span class="text-sm font-bold ${isGrowthPos ? 'text-green-500' : 'text-red-500'}">
                    <i class="fa-solid ${isGrowthPos ? 'fa-caret-up' : 'fa-caret-down'}"></i> ${growthStr} MoM
                </span>
                <span class="text-xl font-bold" style="color: ${progressColor}">${pct}%</span>
            </div>
        `;

            card.addEventListener('click', () => openModal(card.dataset, monthlyMap[month].rawRawData));
            gridEl.appendChild(card);
        });
    };

    const defaultMonth = monthFilter ? monthFilter.value : 'all';
    renderGrid(defaultMonth);

    if (monthFilter) {
        monthFilter.addEventListener('change', () => {
            renderGrid(monthFilter.value);
        });
    }

    // Modal Logic
    const modal = document.getElementById('performanceModal');
    const modalContent = modal.querySelector('.glass-panel');
    const closeBtn = document.getElementById('closeModal');
    let modalChartInstance = null;

    const openModal = (ds, rawData) => {
        document.getElementById('modalTitle').innerText = `${ds.month} Analysis`;
        document.getElementById('modalTarget').innerText = fmt.format(ds.target);
        document.getElementById('modalAchieved').innerText = fmt.format(ds.achievement);
        document.getElementById('modalEfficiency').innerText = `${ds.pct}%`;

        const gLabel = document.getElementById('modalGrowth');
        gLabel.innerText = ds.growth;
        gLabel.className = `font-bold ${ds.growthPos === 'true' ? 'text-green-500' : 'text-red-500'}`;

        const badge = document.getElementById('modalBadge');
        if (Number(ds.pct) >= 100) {
            badge.innerText = 'Exceeding Target';
            badge.className = 'px-4 py-1 rounded-full text-white font-bold text-sm shadow-md bg-green-500';
        } else if (Number(ds.pct) >= 80) {
            badge.innerText = 'On Track';
            badge.className = 'px-4 py-1 rounded-full text-white font-bold text-sm shadow-md bg-yellow-500';
        } else {
            badge.innerText = 'Underperforming';
            badge.className = 'px-4 py-1 rounded-full text-white font-bold text-sm shadow-md bg-red-500';
        }

        // Generate Chart inside Modal
        const ctx = document.getElementById('modalChartCanvas').getContext('2d');
        if (modalChartInstance) modalChartInstance.destroy();

        // Group by day for this month
        let dayMap = {};
        rawData.forEach(r => {
            if (!dayMap[r.day]) dayMap[r.day] = { a: 0, t: 0 };
            dayMap[r.day].a += r.achievement;
            dayMap[r.day].t += r.target;
        });

        let sortedDays = Object.keys(dayMap).sort((a, b) => new Date(a) - new Date(b));

        modalChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: sortedDays.map(d => new Date(d).getDate() || d),
                datasets: [
                    {
                        label: 'Target',
                        data: sortedDays.map(d => dayMap[d].t),
                        borderColor: 'rgba(100, 116, 139, 0.5)',
                        borderDash: [5, 5],
                        fill: false,
                        tension: 0.2
                    },
                    {
                        label: 'Produced',
                        data: sortedDays.map(d => dayMap[d].a),
                        borderColor: '#4f46e5',
                        backgroundColor: 'rgba(79, 70, 229, 0.2)',
                        fill: true,
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                layout: {
                    padding: {
                        left: 20
                    }
                },
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
            }
        });

        modal.classList.remove('hidden');
        // trigger animation
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modalContent.classList.remove('scale-95');
        }, 10);
    };

    closeBtn.addEventListener('click', () => {
        modal.classList.add('opacity-0');
        modalContent.classList.add('scale-95');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 300);
    });
});
