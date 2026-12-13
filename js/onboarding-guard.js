/* ============================================================
   CAPYDIARY - ONBOARDING GUARD
   Prevents access before Capy setup is completed.
   ============================================================ */

(async function checkOnboarding() {
    const username = localStorage.getItem('capyDiaryUser');

    // No logged-in user
    if (!username) {
        window.location.replace('login.html');
        return;
    }

    try {
        // Check onboarding status from backend
        const response = await fetch(
            `http://localhost:3000/api/onboarding/${encodeURIComponent(username)}`
        );

        if (!response.ok) {
            throw new Error('Unable to verify onboarding status.');
        }

        const data = await response.json();

        // Redirect users who haven't completed setup
        if (data.setupCompleted !== true) {
            localStorage.setItem('capySetupCompleted', 'false');
            window.location.replace('capy-selection.html');
            return;
        }

        // Synchronize completed setup
        localStorage.setItem('capySetupCompleted', 'true');
        localStorage.setItem('capySelected', data.capySelected);
        localStorage.setItem('capyNickname', data.capyNickname);

    } catch (error) {
        console.error('Onboarding check failed:', error);

        // Don't allow access if verification fails
        document.body.textContent =
            'Unable to verify your account setup. Please refresh and try again.';
    }
})();