// js/theme.js
const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    if (isDark) {
        document.documentElement.classList.remove('dark');
        document.body.classList.add('theme-yellow');
        localStorage.setItem('theme', 'light');
    } else {
        document.body.classList.remove('theme-yellow');
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
    }
    // Dispatch an event so charts can re-render if needed
    window.dispatchEvent(new Event('theme-toggled'));
};

document.addEventListener('DOMContentLoaded', () => {
    // Check saved theme or system preference
    const savedTheme = localStorage.getItem('theme');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && systemDark)) {
        document.documentElement.classList.add('dark');
        document.body.classList.remove('theme-yellow');
    } else {
        document.documentElement.classList.remove('dark');
        document.body.classList.add('theme-yellow'); // Default light theme
    }

    // Attach to all toggle buttons if they exist
    const toggleBtns = document.querySelectorAll('.theme-toggle, [onclick*="toggleTheme"], button[title="Toggle Theme"], .fa-moon, .fa-sun');
    toggleBtns.forEach(btn => {
        // Remove existing onclick to prevent double firing if we attach via listener
        btn.removeAttribute('onclick');
        btn.addEventListener('click', (e) => {
            // Find closest button/div wrapper to avoid firing multiple times on icon click
            const wrapper = e.target.closest('button') || e.target.closest('.icon-btn') || e.target;
            if (wrapper === e.currentTarget) {
                toggleTheme();
            }
        });
    });

    // Set Current Date in header
    const dateDisplay = document.getElementById('current-date-display');
    if (dateDisplay) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateDisplay.innerText = new Date().toLocaleDateString('en-US', options);
    }
});

window.toggleTheme = toggleTheme;
