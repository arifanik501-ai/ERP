document.addEventListener('DOMContentLoaded', () => {
    // Add enter animation class to body on initial load
    document.body.classList.add('page-transition-enter');

    // Intercept all internal link clicks to play the exit animation
    const links = document.querySelectorAll('a');

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            // Find if it's an internal navigation link (Sidebar links)
            const targetUrl = link.getAttribute('href');

            // Skip external links or anchor links
            if (!targetUrl || targetUrl.startsWith('http') || targetUrl.startsWith('#') || targetUrl.startsWith('javascript:')) {
                return;
            }

            e.preventDefault(); // Stop immediate navigation

            // Trigger the exit animation
            document.body.classList.remove('page-transition-enter');
            document.body.classList.add('page-transition-leave');

            // Wait for the animation to finish before actually navigating
            // The animation takes 0.3s as defined in style.css
            setTimeout(() => {
                window.location.href = targetUrl;
            }, 280); // Slightly less than 300ms to ensure it feels responsive
        });
    });
});
