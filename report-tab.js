
document.addEventListener('DOMContentLoaded', () => {
    const raw = localStorage.getItem('erp_production_data');
    if (!raw) {
        document.getElementById('no-data-warning-report').style.display = 'block';
        return;
    }

    const data = JSON.parse(raw);
    const container = document.getElementById('report-content');

    let totalLoss = 0, totalAchi = 0;

    let totalTarget = 0;
    const monthMap = {};
    data.forEach(r => {
        if (!monthMap[r.month]) monthMap[r.month] = { tgt: 0, ach: 0, loss: 0 };
        monthMap[r.month].tgt += (r.target || 0);
        monthMap[r.month].ach += (r.achievement || 0);
        monthMap[r.month].loss += (r.loss || 0);

        totalAchi += (r.achievement || 0);
        totalLoss += (r.loss || 0);
        totalTarget += (r.target || 0);
    });

    const fmt = new Intl.NumberFormat('en-US');

    const order = { "January": 1, "February": 2, "March": 3, "April": 4, "May": 5, "June": 6, "July": 7, "August": 8, "September": 9, "October": 10, "November": 11, "December": 12 };
    const mKeys = Object.keys(monthMap).sort((a, b) => (order[a] || 99) - (order[b] || 99));

    let rowsHtml = '';
    mKeys.forEach(m => {
        const row = monthMap[m];
        const eff = row.tgt > 0 ? ((row.ach / row.tgt) * 100).toFixed(1) + '%' : 'N/A';

        const diff = row.ach - row.tgt;
        const isSurplus = diff >= 0;
        const diffFormatted = isSurplus ? '+' + fmt.format(diff) : fmt.format(diff);
        const diffClass = isSurplus ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400';

        rowsHtml += `
                    <tr class="transition-colors duration-300 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20">
                        <td class="p-4 font-bold text-gray-800 dark:text-gray-100">${m}</td>
                        <td class="p-4 text-center font-medium">${fmt.format(row.tgt)}</td>
                        <td class="p-4 text-center font-bold text-primary dark:text-indigo-400">${fmt.format(row.ach)}</td>
                        <td class="p-4 text-center font-semibold ${diffClass}">${diffFormatted}</td>
                        <td class="p-4 text-center"><span class="px-3 py-1 bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 rounded-full text-xs font-bold border border-green-200 dark:border-green-800 shadow-sm">${eff}</span></td>
                    </tr>
                `;
    });

    const diffGrand = totalAchi - totalTarget;
    const isGrandSurplus = diffGrand >= 0;
    const summaryWord = isGrandSurplus ? 'surplus' : 'loss';
    const summaryClass = isGrandSurplus ? 'text-green-500 dark:text-green-400' : 'text-red-500 dark:text-red-400';

    container.innerHTML = `
                <div class="report-section glass-panel p-6 mt-8">
                    <h3 class="text-xl font-heading font-extrabold mb-2">Summary Statement</h3>
                    <p class="text-gray-500 dark:text-gray-400 mb-6">
                        The facility manufactured a total of <strong class="text-primary dark:text-indigo-400">${fmt.format(totalAchi)}</strong> ceiling fan units over the recorded period, 
                        resulting in a collective ${summaryWord} of <strong class="${summaryClass}">${fmt.format(Math.abs(diffGrand))}</strong> units against configured targets.
                    </p>
                    
                    <h3 class="text-xl font-heading font-extrabold mb-4">Monthly Breakdown</h3>
                    <div class="border border-indigo-100 dark:border-slate-700/60 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none bg-white dark:bg-slate-800/90 overflow-hidden">
                        <table class="w-full text-left border-collapse whitespace-nowrap">
                            <thead>
                                <tr class="text-xs uppercase tracking-widest font-heading text-indigo-600 dark:text-indigo-300 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-indigo-900/20 dark:to-purple-900/20 border-b border-indigo-100 dark:border-indigo-500/20">
                                    <th class="p-4 font-extrabold">Month</th>
                                    <th class="p-4 font-extrabold text-center">Target Output</th>
                                    <th class="p-4 font-extrabold text-center">Actual Produced</th>
                                    <th class="p-4 font-extrabold text-center">Loss Margin</th>
                                    <th class="p-4 font-extrabold text-center">Efficiency</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100 dark:divide-slate-700/50">
                                ${rowsHtml}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
});
