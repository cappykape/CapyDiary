/* ============================================================
   AUTH GUARD — runs IMMEDIATELY, before DOMContentLoaded
   ============================================================ */
(function authGuard() {
    const isLoggedIn = !!localStorage.getItem('capyDiaryUser');

    if (!isLoggedIn) {
        // Redirect right away
        window.location.replace('../index.html');
        return;
    }

    // Reveal page — body may not exist yet, handle both cases
    if (document.body) {
        document.body.classList.add('auth-ok');
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            document.body.classList.add('auth-ok');
        });
    }
})();


/* ============================================================
   Handle BFCache restore
   ============================================================ */
window.addEventListener('pageshow', () => {
    if (!localStorage.getItem('capyDiaryUser')) {
        window.location.replace('../index.html');
    }
});


/* ============================================================
   MAIN PAGE LOGIC
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {

    /* ============================================================
       MAIN BUTTONS
       ============================================================ */
    const btnDiary     = document.getElementById('btnDiary');
    const btnWake      = document.getElementById('btnWake');
    const btnSettings  = document.getElementById('btnSettings');
    const btnQuestions = document.getElementById('btnQuestions');

    if (btnDiary) {
        btnDiary.addEventListener('click', () => {
            setTimeout(() => {
                window.location.href = 'capys-diary.html';
            }, 150);
        });
    }

    if (btnWake) {
        btnWake.addEventListener('click', () => {
            setTimeout(() => {
                window.location.href = 'wake-capy.html';
            }, 150);
        });
    }

    if (btnSettings) {
        btnSettings.addEventListener('click', () => {
            setTimeout(() => {
                window.location.href = 'settings.html';
            }, 150);
        });
    }

    if (btnQuestions) {
        btnQuestions.addEventListener('click', () => {
            setTimeout(() => {
                window.location.href = 'faq.html';
            }, 150);
        });
    }

    /* ============================================================
       LOGOUT
       ============================================================ */
        const btnLogout = document.getElementById('btnLogout');

        if (btnLogout) {
            btnLogout.addEventListener('click', () => {
                showConfirm({
                    title: 'Leaving already?',
                    message: "Your capy will miss you... Are you sure you want to log out?",
                    confirmText: 'Log me out',
                    cancelText: 'Stay a bit',
                    onConfirm: () => {
                        localStorage.removeItem('capyDiaryUser');

                        // Delay so the click sound finishes before navigation
                        setTimeout(() => {
                            window.location.replace('../index.html');
                        }, 150);
                    }
                });
            });
        }


    /* ============================================================
       IMAGE BUTTON HOVER SWAP
       ============================================================ */
    document.querySelectorAll('[data-hover-src]').forEach(btn => {
        const img = btn.querySelector('img');
        if (!img) return;

        const defaultSrc = img.getAttribute('src');
        const hoverSrc   = btn.dataset.hoverSrc;

        const preload = new Image();
        preload.src = hoverSrc;

        btn.addEventListener('mouseenter', () => img.src = hoverSrc);
        btn.addEventListener('mouseleave', () => img.src = defaultSrc);
        btn.addEventListener('focus',      () => img.src = hoverSrc);
        btn.addEventListener('blur',       () => img.src = defaultSrc);
    });

});