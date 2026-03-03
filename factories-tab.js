
        document.addEventListener('DOMContentLoaded', () => {
            const rawData = localStorage.getItem('erp_production_data');
            if (!rawData) {
                document.getElementById('factory-grid').style.display = 'none';
                document.getElementById('no-data-warning-factories').style.display = 'block';
                return;
            }

            const data = JSON.parse(rawData);

            // For this simplistic dataset which appears to be single-factory (MEP FAN LTD based on inspection), 
            // we will simulate the main factory card, but structure it to iterate over multiple if present.
            const factories = [...new Set(data.map(d => d.factory || 'Main Facility'))];
            const grid = document.getElementById('factory-grid');

            const fmt = new Intl.NumberFormat('en-US');

            factories.forEach(factory => {
                const fData = data.filter(d => (d.factory || 'Main Facility') === factory);
                let ach = 0, tgt = 0;
                fData.forEach(r => { ach += r.achievement; tgt += r.target });
                const eff = tgt > 0 ? ((ach / tgt) * 100).toFixed(1) : 0;

                const card = document.createElement('div');
                card.className = 'factory-card glass-panel';
                card.innerHTML = `
                    <div class="factory-header">
                        <div>
                            <div class="factory-name">${factory}</div>
                            <div class="factory-location">Headquarters</div>
                        </div>
                        <span class="status-badge ${ach > 0 ? 'active' : ''}">${ach > 0 ? 'Active' : 'Idle'}</span>
                    </div>
                    <div class="factory-stats">
                        <div class="stat-item">
                            <span>Total Output</span>
                            <strong>${fmt.format(ach)}</strong>
                        </div>
                        <div class="stat-item">
                            <span>Efficiency</span>
                            <strong style="color: ${eff >= 90 ? 'var(--success)' : 'var(--warning)'}">${eff}%</strong>
                        </div>
                    </div>
                `;
                grid.appendChild(card);
            });
        });
    