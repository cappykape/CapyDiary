/* ============================================================
   AUTH GUARD — signed-out users cannot access this page
   ============================================================ */
(function authGuard() {
    const isLoggedIn = !!localStorage.getItem('capyDiaryUser');
    if (!isLoggedIn) {
        window.location.replace('login.html');
        return;
    }
    if (document.body) {
        document.body.classList.add('auth-ok');
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            document.body.classList.add('auth-ok');
        });
    }
})();

window.addEventListener('pageshow', () => {
    if (!localStorage.getItem('capyDiaryUser')) {
        window.location.replace('login.html');
    }
}); 


/* ============================================================
   CAPY SELECTION PAGE
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

    /* ============================================================
       DATA
       ============================================================ */
    const capybaras = [
        {
            id: 'capy',
            name: 'Capy Capybara',
            img: '../Final-Assets/Capy-Variations/Capy.png',
            quote: '"Wait, what happened? I need the full story."'
        },
        {
            id: 'diva',
            name: 'Diva Capybara',
            img: '../Final-Assets/Capy-Variations/CapyDiva.png',
            quote: '"Ugh, finally. Did you bring my iced latte or just your problems?"'
        },
        {
            id: 'heartthrob',
            name: 'Heartthrob Capybara',
            img: '../Final-Assets/Capy-Variations/CapyHeartthrob.png',
            quote: '"*winks* Hey there, good looking. Ready to talk about your day?"'
        },
        {
            id: 'butler',
            name: 'Butler Capybara',
            img: '../Final-Assets/Capy-Variations/CapyButler.png',
            quote: '"At your service, my liege. How may I assist you this fine hour?"'
        },
        {
            id: 'bubbly',
            name: 'Bubbly Capybara',
            img: '../Final-Assets/Capy-Variations/CapyBubbly.png',
            quote: '"OMG hiiii!! 🌸 I am SO excited to hear all about your day!"'
        },
        {
            id: 'genz',
            name: 'GenZ Capybara',
            img: '../Final-Assets/Capy-Variations/CapyGenZ.png',
            quote: '"no cap, that sounds lowkey stressful. spill the tea rn."'
        }
    ];

    /* ============================================================
       STATE
       ============================================================ */
    let currentIndex = 0;

    /* ============================================================
       DOM REFERENCES
       ============================================================ */
    const capyDisplayImg  = document.getElementById('capyDisplayImg');
    const capyDisplayName = document.getElementById('capyDisplayName');
    const capyQuote       = document.getElementById('capyQuote');
    const btnPrev         = document.getElementById('prevCapy');
    const btnNext         = document.getElementById('nextCapy');
    const btnConfirm      = document.getElementById('btnConfirm');
    const btnBack         = document.getElementById('btnBack');
    const nicknameInput   = document.getElementById('capyNickname');

    /* ============================================================
       UPDATE DISPLAY
       ============================================================ */
    function updateDisplay() {
        const currentCapy = capybaras[currentIndex];

        // Update image and alt text
        capyDisplayImg.src = currentCapy.img;
        capyDisplayImg.alt = currentCapy.name;

        // Update name and quote
        capyDisplayName.textContent = currentCapy.name;
        capyQuote.textContent = currentCapy.quote;
    }

    /* ============================================================
       PREVIOUS
       ============================================================ */
    btnPrev.addEventListener('click', () => {
        currentIndex--;

        if (currentIndex < 0) {
            currentIndex = capybaras.length - 1;
        }

        updateDisplay();
    });

    /* ============================================================
       NEXT
       ============================================================ */
    btnNext.addEventListener('click', () => {
        currentIndex++;

        if (currentIndex >= capybaras.length) {
            currentIndex = 0;
        }

        updateDisplay();
    });

    /* ============================================================
       CONFIRM
       ============================================================ */
    btnConfirm.addEventListener('click', async () => {
        const nickname = nicknameInput.value.trim();
        const selectedCapy = capybaras[currentIndex];
        const username = localStorage.getItem('capyDiaryUser');

        // Check if user is logged in
        if (!username) {
            alert('Please log in first.');
            window.location.replace('login.html');
            return;
        }

        // Check if a Capy personality is selected
        if (!selectedCapy) {
            alert('Please choose a Capybara personality.');
            return;
        }

        // Validate nickname using CapyDiary popup
        if (!nickname || nickname.length > 30) {
            showConfirm({
                title: 'Nickname Required!',
                message: 'Please give your Capy companion a nickname (1–30 characters).',
                confirmText: 'Got it!',
                showCancel: false,
                onConfirm: () => {
                    nicknameInput.focus();
                }
            });
            return;
        }

        // Prevent multiple submissions
        btnConfirm.disabled = true;

        try {
            /* ====================================================
               SAVE CAPY TO BACKEND
               ==================================================== */
            const response = await fetch('http://localhost:3000/api/onboarding/complete', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username: username,
                    capySelected: selectedCapy.id,
                    capyNickname: nickname
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Could not save your Capy.');
            }

            /* ====================================================
               SAVE CAPY LOCALLY
               ==================================================== */
            localStorage.setItem('capySelected', selectedCapy.id);
            localStorage.setItem('capyNickname', nickname);
            localStorage.setItem('capyAvatar', selectedCapy.img);
            localStorage.setItem('capySetupCompleted', 'true');

            // Clear previous conversation history
            localStorage.removeItem('capyActiveChat');

            /* ====================================================
               CONTINUE TO WAKE CAPY
               ==================================================== */
            window.location.replace('wake-capy.html');

        } catch (error) {
            console.error('Error saving Capy:', error);

            alert(error.message || 'Server error. Please try again.');

            btnConfirm.disabled = false;
        }
    });

    /* ============================================================
       BACK
       ============================================================ */
    btnBack.addEventListener('click', (e) => {
        e.preventDefault();

        showConfirm({
            title: 'Leaving so soon?',
            message: "Your account has been created, but you haven't chosen your Capy companion yet. You'll need to complete your Capy selection before using CapyDiary.",
            confirmText: 'Go Back',
            cancelText: 'Keep Choosing',

            onConfirm: () => {
                window.location.replace('../index.html');
            }
        });
    });

    /* ============================================================
       INITIALIZE
       ============================================================ */
    updateDisplay();

});
