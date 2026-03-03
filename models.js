document.addEventListener('DOMContentLoaded', () => {
    const storedData = localStorage.getItem('erp_production_data');
    if (!storedData) {
        document.querySelector('.grid').style.display = 'none';
        document.getElementById('no-data-warning-models').style.display = 'block';
        return;
    }

    const data = JSON.parse(storedData);
    const tbody = document.getElementById('model-table-body');
    const fmt = new Intl.NumberFormat('en-US');

    // Aggregate by Model (item)
    const itemCodeMap = {
        "24 Inch Super Ceiling Fan - Ivory": "CF2401/CF2401IV",
        "36 Inch Hero Ceiling Fan - Ivory": "CF3601/CF3601IV",
        "36 Inch Hero Ceiling Fan- Ivory (Without Regulator)": "CR3601IV",
        "48 Inch Popular Ceiling Fan - Ivory": "CF4801/CF4801IV",
        "48 Inch Popular Ceiling Fan- Ivory (Without Regulator)": "CR4801IV",
        "56 Inch Crown Ceiling Fan - Ivory": "CF5607/CF5607IV",
        "56 Inch Premium Ceiling Fan - Ivory": "CF5601/CF5601IV",
        "56 Inch Premium Ceiling Fan With Gang Regulator - Ivory": "CG5601/CG5601IV",
        "56 Inch Premium Ceiling Fan- Ivory (Without Regulator)": "CR5601IV",
        "56 Inch Premium Gold Ceiling Fan - Ivory": "CF5603/CF5603IV",
        "56 Inch Premium Plus Ceiling Fan - Ivory": "CF5606/CF5606IV",
        "56 Inch Premium Plus Ceiling Fan With Gang Regulator - Ivory": "CG5606/CG5606IV",
        "56 Inch Premium Plus Ceiling Fan- Ivory (Without Regulator)": "CR5606IV",
        "56 Inch Speed King Ceiling Fan - Ivory": "CF5602/CF5602IV",
        "5.5 Inchs Circle Electric Motor (Hero)": "CF3601M",
        "56 Inch Premium Ceiling Fan- White (Without Regulator)": "CR5601WH"
    };

    const reverseItemCodeMap = {};
    for (const [fullName, shortName] of Object.entries(itemCodeMap)) {
        reverseItemCodeMap[shortName] = fullName;
    }

    // Extract unique months for the dropdown
    const availableMonths = new Set();
    data.forEach(row => {
        if (row.month && row.month !== 'Unknown') {
            availableMonths.add(row.month);
        }
    });

    // Populate month filter dropdown
    const monthFilter = document.getElementById('monthFilter-models');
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

    let pieChartInstance = null;

    const renderDashboard = (filterMonth = 'all') => {
        const modelMap = {};
        data.forEach(row => {
            if (filterMonth !== 'all' && row.month !== filterMonth) return;

            let key = row.item ? String(row.item).trim() : 'Unknown Model';
            if (key === 'Unknown Model') return;
            key = itemCodeMap[key] || key;

            if (!modelMap[key]) modelMap[key] = { target: 0, achievement: 0 };
            modelMap[key].target += (row.target || 0);
            modelMap[key].achievement += (row.achievement || 0);
        });

        // Sort models by achievement desc
        const sortedModels = Object.keys(modelMap).sort((a, b) => modelMap[b].achievement - modelMap[a].achievement);

        // Top Model Highlight
        if (sortedModels.length > 0) {
            const topModel = sortedModels[0];
            document.getElementById('top-model-name').innerText = topModel;
            document.getElementById('top-model-qty').innerText = fmt.format(modelMap[topModel].achievement);
        } else {
            document.getElementById('top-model-name').innerText = 'No Data';
            document.getElementById('top-model-qty').innerText = '0';
        }

        // Calculate grand total for contribution %
        let grandTotal = 0;
        sortedModels.forEach(m => grandTotal += modelMap[m].achievement);

        // Render Table
        tbody.innerHTML = '';
        sortedModels.forEach((model, index) => {
            const achievement = modelMap[model].achievement;
            const contribution = grandTotal > 0 ? ((achievement / grandTotal) * 100).toFixed(1) : 0;
            const fullName = reverseItemCodeMap[model] || model;

            const tr = document.createElement('tr');
            tr.className = `transition-colors duration-300 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/20`;
            tr.innerHTML = `
            <td class="p-4 text-center font-bold text-gray-500 dark:text-gray-400">${index + 1}</td>
            <td class="p-4 font-medium dark:text-gray-200" title="${fullName}" style="cursor: help;">${model}</td>
            <td class="p-4 text-center font-bold text-gray-800 dark:text-gray-100">${fmt.format(achievement)}</td>
            <td class="p-4 text-center font-semibold text-primary dark:text-indigo-400">${contribution}%</td>
        `;
            tbody.appendChild(tr);
        });

        // Render Pie Chart
        const ctx = document.getElementById('modelPieChart').getContext('2d');
        if (pieChartInstance) pieChartInstance.destroy();

        // Take top 6 for pie chart, group rest as "Others"
        const topModelsForChart = sortedModels.slice(0, 6);
        const labels = topModelsForChart.map(m => m.length > 20 ? m.substring(0, 20) + '...' : m);
        const dataVals = topModelsForChart.map(m => modelMap[m].achievement);

        if (sortedModels.length > 6) {
            let otherTotal = 0;
            for (let i = 6; i < sortedModels.length; i++) {
                otherTotal += modelMap[sortedModels[i]].achievement;
            }
            labels.push('Others');
            dataVals.push(otherTotal);
        }

        pieChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: dataVals,
                    backgroundColor: [
                        '#4f46e5', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#94a3b8'
                    ],
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '65%',
                animation: {
                    animateScale: true,
                    animateRotate: true,
                    duration: 1500,
                    easing: 'easeOutQuart'
                },
                elements: {
                    arc: {
                        borderWidth: 0,
                        hoverOffset: 10 // Increase hover offset for better animation
                    }
                },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: document.documentElement.classList.contains('dark') ? '#f8fafc' : '#333333',
                            font: { size: 11, family: 'Inter' }
                        }
                    },
                    tooltip: {
                        enabled: false,
                        external: function (context) {
                            // Tooltip Element
                            let tooltipEl = document.getElementById('chartjs-tooltip');

                            // Create element on first render
                            if (!tooltipEl) {
                                tooltipEl = document.createElement('div');
                                tooltipEl.id = 'chartjs-tooltip';
                                document.body.appendChild(tooltipEl);
                            }

                            // Hide if no tooltip
                            const tooltipModel = context.tooltip;
                            if (tooltipModel.opacity === 0) {
                                tooltipEl.style.opacity = 0;
                                return;
                            }

                            // Set Text
                            if (tooltipModel.body) {
                                const titleLines = tooltipModel.title || [];
                                const bodyLines = tooltipModel.body.map(bodyItem => bodyItem.lines);

                                let innerHtml = '<div>';
                                titleLines.forEach(function (title) {
                                    innerHtml += '<div style="font-size:0.75rem; color: rgba(0,0,0,0.6); margin-bottom: 2px;">' + title + '</div>';
                                });
                                bodyLines.forEach(function (body, i) {
                                    innerHtml += '<div>' + body + '</div>';
                                });
                                innerHtml += '</div>';

                                tooltipEl.innerHTML = innerHtml;
                            }

                            const position = context.chart.canvas.getBoundingClientRect();

                            // Display, position, and set styles for font
                            tooltipEl.style.opacity = 1;
                            tooltipEl.style.position = 'absolute';
                            tooltipEl.style.left = position.left + window.pageXOffset + tooltipModel.caretX + 'px';
                            tooltipEl.style.top = position.top + window.pageYOffset + tooltipModel.caretY - 10 + 'px';
                            tooltipEl.style.padding = tooltipModel.padding + 'px ' + tooltipModel.padding + 'px';
                            tooltipEl.style.pointerEvents = 'none';
                        }
                    }
                }
            }
        });
    };

    const defaultMonth = monthFilter ? monthFilter.value : 'all';
    renderDashboard(defaultMonth);

    if (monthFilter) {
        monthFilter.addEventListener('change', () => {
            renderDashboard(monthFilter.value);
        });
    }

    // Re-render chart on theme toggle to update text color
    window.addEventListener('theme-toggled', () => {
        renderDashboard(monthFilter ? monthFilter.value : 'all');
    });
});
