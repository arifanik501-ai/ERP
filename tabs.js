document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.nav-item[data-tab]');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = tab.getAttribute('data-tab');

            // Deactivate all nav items
            document.querySelectorAll('.nav-item').forEach(nav => {
                nav.classList.remove('active');
            });

            // Activate current nav item everywhere (e.g., sidebar)
            document.querySelectorAll(`.nav-item[data-tab="${targetId}"]`).forEach(nav => {
                nav.classList.add('active');
            });

            // Hide all panes
            tabPanes.forEach(pane => {
                pane.style.opacity = '0';
                pane.style.display = 'none';
            });

            // Show target pane
            const targetPane = document.getElementById(`tab-${targetId}`);
            if (targetPane) {
                targetPane.style.display = 'block';
                // Delay slightly to allow display:block to take effect before fixing charts opacity
                setTimeout(() => {
                    // Trigger resize for Chart.js instances inside the newly visible tab
                    window.dispatchEvent(new Event('resize'));
                    targetPane.style.opacity = '1';
                }, 50);
            }
        });
    });
});
