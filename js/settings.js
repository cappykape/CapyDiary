document.addEventListener('DOMContentLoaded', () => {


    /* ============================================================
   SETTINGS TABS — accessible tab switching
   ============================================================ */
const tabs   = Array.from(document.querySelectorAll('.settings-tab'));
const panels = Array.from(document.querySelectorAll('.settings-panel'));

function selectTab(tab) {
    tabs.forEach(t => {
        const isActive = t === tab;
        t.classList.toggle('is-active', isActive);
        t.setAttribute('aria-selected', String(isActive));
        t.setAttribute('tabindex', isActive ? '0' : '-1');
    });

    panels.forEach(panel => {
        panel.hidden = panel.id !== tab.getAttribute('aria-controls');
    });
}

tabs.forEach((tab, i) => {
    // Click
    tab.addEventListener('click', () => selectTab(tab));

    // Keyboard
    tab.addEventListener('keydown', (e) => {
        let next = null;

        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
            next = tabs[(i + 1) % tabs.length];
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            next = tabs[(i - 1 + tabs.length) % tabs.length];
        } else if (e.key === 'Home') {
            next = tabs[0];
        } else if (e.key === 'End') {
            next = tabs[tabs.length - 1];
        }

        if (next) {
            e.preventDefault();
            next.focus();
            selectTab(next);
        }
    });
});

    /* ============================================================
    BACK BUTTON
    ============================================================ */
    const btnBack = document.getElementById('btnBack');

    if (btnBack) {
        btnBack.addEventListener('click', () => {
            setTimeout(() => {
                if (window.history.length > 1) {
                    window.history.back();
                } else {
                    window.location.replace('home.html');
                }
            }, 150);
        });
    }


    /* ============================================================
       AUTH GUARD
       ============================================================ */

    (function authGuard() {

        const isLoggedIn =
            !!localStorage.getItem('capyDiaryUser');

        if (!isLoggedIn) {
            window.location.replace('../index.html');
            return;
        }

        if (document.body) {
            document.body.classList.add('auth-ok');
        }

    })();


    window.addEventListener('pageshow', () => {

        if (!localStorage.getItem('capyDiaryUser')) {
            window.location.replace('../index.html');
        }

    });


    /* ============================================================
       CURRENT USER
       ============================================================ */

    const username =
        localStorage.getItem('capyDiaryUser');

    if (!username) {
        return;
    }


    /* ============================================================
       SETTINGS BUTTONS
       ============================================================ */

    const soundEffectsBtn =
        document.getElementById('soundEffectsBtn');

    const bgMusicBtn =
        document.getElementById('bgMusicBtn');

    const capyPersonalityBtn =
        document.getElementById('capyPersonalityBtn');

    const diaryCompressionBtn =
        document.getElementById('diaryCompressionBtn');


    /* ============================================================
       LOAD SETTINGS FROM BACKEND
       ============================================================ */

    function loadSettings() {

        fetch(
            `http://localhost:3000/settings/${encodeURIComponent(username)}`
        )
        .then(response => {

            if (!response.ok) {
                throw new Error(
                    `Failed to load settings: ${response.status}`
                );
            }

            return response.json();

        })
        .then(data => {
            console.log('Settings loaded:', data);

            if (!data.settings) {
                if (soundEffectsBtn) {
                    soundEffectsBtn.disabled = false;
                    soundEffectsBtn.classList.remove('is-loading');
                }
                if (bgMusicBtn) {
                    bgMusicBtn.disabled = false;
                    bgMusicBtn.classList.remove('is-loading');
                }
                return;
            }

            const settings = data.settings;


            /* ----------------------------------------------------
               SOUND EFFECTS
               ---------------------------------------------------- */

                if (soundEffectsBtn) {
                    const enabled = settings.soundEffects === true;
                    soundEffectsBtn.setAttribute('aria-checked', String(enabled));
                    localStorage.setItem('capySoundEffects', String(enabled));   // sync
                    soundEffectsBtn.disabled = false;
                    soundEffectsBtn.classList.remove('is-loading');
                }


            /* ----------------------------------------------------
               BACKGROUND MUSIC
               ---------------------------------------------------- */

                if (bgMusicBtn) {
                    const enabled = settings.backgroundMusic === true;
                    bgMusicBtn.setAttribute('aria-checked', String(enabled));
                    localStorage.setItem('capyBackgroundMusic', String(enabled));  // sync

                    // Sync background music with the saved setting
                    if (typeof AudioManager !== 'undefined') {
                        AudioManager.syncMusic();
                    }


                    bgMusicBtn.disabled = false;
                    bgMusicBtn.classList.remove('is-loading');
                }

            /* ----------------------------------------------------
               CAPY PERSONALITY
               ---------------------------------------------------- */

            if (capyPersonalityBtn) {

                if (
                    settings.capyPersonality &&
                    settings.capyPersonality !== 'default'
                ) {
                    capyPersonalityBtn.textContent =
                        settings.capyPersonality;
                } else {
                    capyPersonalityBtn.textContent = 'Choose';
                }
            }


            /* ----------------------------------------------------
               DIARY COMPRESSION
               ---------------------------------------------------- */

            if (diaryCompressionBtn) {

                if (
                    settings.diaryCompression !== undefined
                ) {
                    diaryCompressionBtn.textContent =
                        `${settings.diaryCompression}%`;
                } else {
                    diaryCompressionBtn.textContent =
                        'Adjust';
                }
            }

        })

    .catch(error => {
        console.error('Error loading settings:', error);

        if (soundEffectsBtn) {
            soundEffectsBtn.disabled = false;
            soundEffectsBtn.classList.remove('is-loading');
        }
        if (bgMusicBtn) {
            bgMusicBtn.disabled = false;
            bgMusicBtn.classList.remove('is-loading');
        }
    });
    }  

    /* ============================================================
       SAVE SETTINGS TO BACKEND
       ============================================================ */

    function saveSettings(settings) {

        fetch(
            `http://localhost:3000/settings/${encodeURIComponent(username)}`,
            {
                method: 'PUT',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(settings)
            }
        )
        .then(response => {

            if (!response.ok) {
                throw new Error(
                    `Failed to save settings: ${response.status}`
                );
            }

            return response.json();

        })
        .then(data => {

            console.log(
                'Settings saved:',
                data
            );

        })
        .catch(error => {

            console.error(
                'Error saving settings:',
                error
            );

        });

    }



    /* ============================================================
       DIARY COMPRESSION — CLICK TO CHANGE 
       ============================================================ */
    if (diaryCompressionBtn) {
        diaryCompressionBtn.addEventListener('click', () => {
            const currentVal = parseInt(diaryCompressionBtn.textContent.replace('%', '')) || 50;

            showConfirm({
                title: 'Diary Compression',
                message: 'Adjust the detail of your diary entries. \n0 = Very Detailed, 100 = Short Summary.',
                confirmText: 'Save',
                cancelText: 'Cancel',
                showSlider: true,            // Turns on the new slider feature
                currentSliderValue: currentVal,
                onConfirm: (sliderValue) => {
                    const level = parseInt(sliderValue, 10);
                    
                    // Update frontend visually
                    diaryCompressionBtn.textContent = `${level}%`;
                    
                    // Save to backend
                    saveSettings({ diaryCompression: level });
                    
                    // Save to localStorage for wake-capy page
                    localStorage.setItem('diaryCompression', level);
                }
            });
        });
    }

        /* ============================================================
        PASSWORD STRENGTH CHECKER
        Levels match backend requirements:
        - WEAK   = missing any required element (blocked)
        - MEDIUM = has all minimums, could be stronger (allowed)
        - STRONG = minimums + extra strength (allowed)
        ============================================================ */
        function getPasswordStrength(password) {
            if (!password) {
                return { level: 'empty', score: 0, percent: 0, label: '' };
            }

            const hasLength = password.length >= 8;
            const hasLower  = /[a-z]/.test(password);
            const hasUpper  = /[A-Z]/.test(password);
            const hasNumber = /[0-9]/.test(password);
            const hasSymbol = /[^a-zA-Z0-9]/.test(password);

            // Build a list of what's missing (for the label)
            const missing = [];
            if (!hasLength) missing.push('8+ characters');
            if (!hasLower)  missing.push('lowercase');
            if (!hasUpper)  missing.push('uppercase');
            if (!hasNumber) missing.push('a number');

            // ── Any required element missing → WEAK (blocked) ──
            if (missing.length > 0) {
                // Fill grows with length so it feels responsive
                const percent = Math.min(30, Math.round((password.length / 8) * 30));
                return {
                    level: 'weak',
                    score: 0,
                    percent,
                    label: `Missing: ${missing.join(', ')}`
                };
            }

            // ── All minimums met. Now score for bonus strength. ──
            let score = 4;                 // length + lower + upper + number
            if (hasSymbol) score++;
            if (password.length >= 12) score++;

            if (score <= 4) {
                return {
                    level: 'medium',
                    score,
                    percent: 70,
                    label: 'Medium — add a symbol or 12+ characters to strengthen'
                };
            }

            return {
                level: 'strong',
                score,
                percent: 100,
                label: 'Strong password 💪'
            };
        }

    /* ============================================================
    REUSABLE FORM MODAL (for Change Email / Change Password)
    ============================================================ */
    function showFormModal({ title, fields, submitText, cancelText, onSubmit, onCancel }) {
        const previouslyFocused = document.activeElement;

        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';

        const fieldsHTML = fields.map(field => `
            <div class="form-modal-field">
                <label for="fm-${field.name}">${field.label}</label>
                <input
                    type="${field.type || 'text'}"
                    id="fm-${field.name}"
                    name="${field.name}"
                    placeholder="${field.placeholder || ''}"
                    ${field.required ? 'required' : ''}
                    ${field.maxlength ? `maxlength="${field.maxlength}"` : ''}
                    ${field.minlength ? `minlength="${field.minlength}"` : ''}
                    autocomplete="${field.autocomplete || 'off'}"
                >
                ${field.strength ? `
                <div class="password-strength" data-for="fm-${field.name}">
                    <div class="password-strength-bar">
                        <div class="password-strength-fill"></div>
                    </div>
                    <p class="password-strength-label"></p>
                </div>
            ` : ''}
            </div>
        `).join('');

        overlay.innerHTML = `
            <div class="confirm-card form-modal-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="formModalTitle">
                <h2 class="confirm-title" id="formModalTitle">${title}</h2>
                <form class="form-modal-body" novalidate>
                    ${fieldsHTML}
                    <p class="form-modal-message" id="formModalMessage" aria-live="polite"></p>
                    <div class="confirm-actions">
                        <button type="button" class="confirm-btn confirm-btn-cancel" id="formCancel">
                            ${cancelText || 'Cancel'}
                        </button>
                        <button type="submit" class="confirm-btn confirm-btn-ok" id="formSubmit">
                            ${submitText || 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add('show'));

        // Wire up live password strength for fields that requested it
        fields.forEach(field => {
            if (!field.strength) return;

            const input   = overlay.querySelector(`#fm-${field.name}`);
            const meter   = overlay.querySelector(`.password-strength[data-for="fm-${field.name}"]`);
            if (!input || !meter) return;

            const fill    = meter.querySelector('.password-strength-fill');
            const label   = meter.querySelector('.password-strength-label');

            input.addEventListener('input', () => {
                const result = getPasswordStrength(input.value);

                if (result.level === 'empty') {
                    meter.className = 'password-strength';
                    if (fill)  fill.style.width = '0%';
                    if (label) label.textContent = '';
                    return;
                }

                meter.className = `password-strength is-${result.level}`;
                if (fill)  fill.style.width = `${result.percent}%`;
                if (label) label.textContent = result.label;
            });
        });

        // Focus the first input
        setTimeout(() => {
            const firstInput = overlay.querySelector('input');
            if (firstInput) firstInput.focus();
        }, 50);

        const form = overlay.querySelector('form');
        const message = overlay.querySelector('#formModalMessage');

        function close(callback) {
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.remove();
                if (previouslyFocused && previouslyFocused.focus) {
                    previouslyFocused.focus();
                }
                if (typeof callback === 'function') callback();
            }, 250);
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const data = {};
            fields.forEach(f => {
                data[f.name] = overlay.querySelector(`#fm-${f.name}`).value.trim();
            });

            try {
                const errorMessage = await onSubmit(data, message);
                if (errorMessage) {
                    message.textContent = errorMessage;
                } else {
                    close();
                }
            } catch (err) {
                console.error('Form submit error:', err);
                message.textContent = 'Something went wrong. Try again.';
            }
        });

        overlay.querySelector('#formCancel').addEventListener('click', () => close(onCancel));

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) close(onCancel);
        });

        document.addEventListener('keydown', function escHandler(e) {
            if (e.key === 'Escape') {
                document.removeEventListener('keydown', escHandler);
                close(onCancel);
            }
        });
    }


    /* ============================================================
    CHANGE EMAIL
    ============================================================ */
    const changeEmailBtn = document.getElementById('changeEmailBtn');

    if (changeEmailBtn) {
        changeEmailBtn.addEventListener('click', () => {
            showFormModal({
                title: 'Change your email?',
                fields: [
                    {
                        name: 'currentPassword',
                        label: 'Current password',
                        type: 'password',
                        required: true,
                        maxlength: 128
                    },
                    {
                        name: 'newEmail',
                        label: 'New email',
                        type: 'email',
                        placeholder: 'you@example.com',
                        required: true,
                        maxlength: 254
                    }
                ],
                submitText: 'Update email',
                cancelText: 'Cancel',
                onSubmit: async (data) => {
                    if (!data.currentPassword) return 'Please enter your current password.';
                    if (!data.newEmail) return 'Please enter a new email.';
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.newEmail)) {
                        return 'That email format looks invalid.';
                    }

                    const username = localStorage.getItem('capyDiaryUser');
                    if (!username) return 'You are not logged in.';

                    const res = await fetch(
                        `http://localhost:3000/api/user/${encodeURIComponent(username)}/email`,
                        {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                currentPassword: data.currentPassword,
                                newEmail: data.newEmail
                            })
                        }
                    );

                    const result = await res.json();
                    if (!res.ok) return result.message || 'Failed to update email.';

                    // Success — show a friendly confirmation
                    setTimeout(() => {
                        showConfirm({
                            title: 'Email updated!',
                            message: 'Your new email has been saved.',
                            confirmText: 'Great',
                            cancelText: 'Close',
                            onConfirm: () => {},
                            onCancel: () => {}
                        });
                    }, 300);

                    return null;
                }
            });
        });
    }


    /* ============================================================
    CHANGE PASSWORD
    ============================================================ */
    const changePasswordBtn = document.getElementById('changePasswordBtn');

    if (changePasswordBtn) {
        changePasswordBtn.addEventListener('click', () => {
            showFormModal({
                title: 'Change your password?',
                    fields: [
                        {
                            name: 'currentPassword',
                            label: 'Current password',
                            type: 'password',
                            required: true
                        },
                        {
                            name: 'newPassword',
                            label: 'New password',
                            type: 'password',
                            placeholder: 'At least 8 characters',
                            required: true,
                            strength: true,
                            autocomplete: 'new-password'
                        }
                    ],
                submitText: 'Update password',
                cancelText: 'Cancel',
                onSubmit: async (data) => {
                    if (!data.currentPassword) return 'Please enter your current password.';
                    if (!data.newPassword) return 'Please enter a new password.';

                    const strength = getPasswordStrength(data.newPassword);
                    if (strength.level === 'weak') {
                        return 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and numbers.';
                    }

                    if (data.newPassword === data.currentPassword) {
                        return 'New password must be different from the current one.';
                    }
                    const username = localStorage.getItem('capyDiaryUser');
                    if (!username) return 'You are not logged in.';

                    const res = await fetch(
                        `http://localhost:3000/api/user/${encodeURIComponent(username)}/password`,
                        {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                currentPassword: data.currentPassword,
                                newPassword: data.newPassword
                            })
                        }
                    );

                    const result = await res.json();
                    if (!res.ok) return result.message || 'Failed to update password.';

                    setTimeout(() => {
                        showConfirm({
                            title: 'Password updated!',
                            message: 'Use your new password next time you log in.',
                            confirmText: 'Got it',
                            cancelText: 'Close',
                            onConfirm: () => {},
                            onCancel: () => {}
                        });
                    }, 300);

                    return null;
                }
            });
        });
    }

    /* ============================================================
       CHANGE ACCOUNT — WITH CONFIRMATION
       ============================================================ */

    const changeAccountBtn =
        document.getElementById('changeAccountBtn');

    if (changeAccountBtn) {

        changeAccountBtn.addEventListener('click', () => {

            showConfirm({

                title: 'Switch accounts?',

                message:
                    "You'll need to log in again to see your diary.",

                confirmText: 'Switch',

                cancelText: 'Never mind',

                onConfirm: () => {

                    // Clear login state
                    localStorage.removeItem(
                        'capyDiaryUser'
                    );

                    // Replace so settings isn't in history
                    window.location.replace(
                        'login.html'
                    );

                }

            });

        });

    }


    /* ============================================================
       CHANGE CAPY PERSONALITY — WITH CONFIRMATION
       ============================================================ */
    if (capyPersonalityBtn) {
        capyPersonalityBtn.addEventListener('click', () => {

            // Check if the user has completed Capy selection
            const setupCompleted = localStorage.getItem('capySetupCompleted') === 'true';
            const selectedCapy = localStorage.getItem('capySelected');
            const capyNickname = localStorage.getItem('capyNickname');

            if (!setupCompleted || !selectedCapy || !capyNickname) {
                showConfirm({
                    title: 'Choose your Capy!',
                    message: "You haven't selected and named a Capy companion yet! Let's finish setting up your Capy.",
                    confirmText: 'Choose Capy',
                    cancelText: 'Not now',
                    onConfirm: () => {
                        window.location.href = 'capy-selection.html';

                    }
                });
                return;
                
            }
            
            // Check if the user has an active chat history
            const savedChat = JSON.parse(localStorage.getItem('capyActiveChat')) || [];

            // If the chat has more than 1 message (meaning the user actually replied to the welcome message)
            if (savedChat.length > 1) {
                showConfirm({
                    title: 'Unsaved Chat Alert!',
                    message: 'You have an ongoing conversation! Switching capybaras now will permanently delete it. Are you sure?',
                    confirmText: 'Switch anyway',
                    cancelText: 'Never mind',
                    onConfirm: () => {
                        window.location.href = 'capy-selection.html';
                    }
                });
            } else {
                // 3. The standard prompt if there is no active conversation
                showConfirm({
                    title: 'Meet a new capy?',
                    message: "Your current capy might get a little jealous... Want to pick a new one?",
                    confirmText: 'New capy',
                    cancelText: 'Keep mine',
                    onConfirm: () => {
                        window.location.href = 'capy-selection.html';
                    }
                });
            }
        });
    }

    /* ============================================================
   DELETE ACCOUNT: with verification code + cute confirmation
   ============================================================ */
    const deleteAccountBtn = document.getElementById('deleteAccountBtn');

    if (deleteAccountBtn) {
        deleteAccountBtn.addEventListener('click', () => {
            showDeleteAccountModal();
        });
    }

    function showDeleteAccountModal() {
        const previouslyFocused = document.activeElement;
        const overlay = document.createElement('div');
        overlay.className = 'confirm-overlay';

        overlay.innerHTML = `
            <div class="confirm-card delete-account-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="deleteTitle">

                <h2 class="confirm-title" id="deleteTitle">Delete Your Account?</h2>
                <p class="delete-subtitle" id="deleteSubtitle">
                    We'll send a 6-digit code to verify it's you.
                </p>

                <!-- STEP 1: EMAIL -->
                <div id="deleteStep1">
                    <label for="deleteEmail" class="delete-label">Email</label>
                    <input
                        type="email"
                        id="deleteEmail"
                        class="delete-input"
                        placeholder="you@example.com"
                        maxlength="254"
                        autocomplete="email"
                    >
                    <p class="delete-message" id="deleteMessage1" aria-live="polite"></p>
                    <div class="delete-actions">
                        <button type="button" class="confirm-btn confirm-btn-cancel" id="deleteCancel1">
                            Cancel
                        </button>
                        <button type="button" class="confirm-btn delete-confirm-btn" id="deleteSendCode">
                            Send Code
                        </button>
                    </div>
                </div>

                <!-- STEP 2: CODE -->
                <div id="deleteStep2" hidden>
                    <label for="deleteCode" class="delete-label">6-digit code</label>
                    <input
                        type="text"
                        id="deleteCode"
                        class="delete-input"
                        placeholder="123456"
                        maxlength="6"
                        inputmode="numeric"
                        autocomplete="one-time-code"
                    >
                    <p class="delete-message" id="deleteMessage2" aria-live="polite"></p>
                    <div class="delete-actions">
                        <button type="button" class="confirm-btn confirm-btn-cancel" id="deleteBack">
                            Back
                        </button>
                        <button type="button" class="confirm-btn delete-confirm-btn" id="deleteFinal">
                            Delete Account
                        </button>
                    </div>
                </div>

            </div>
        `;

        document.body.appendChild(overlay);
        requestAnimationFrame(() => overlay.classList.add('show'));

        setTimeout(() => {
            document.getElementById('deleteEmail')?.focus();
        }, 80);

        let pendingEmail = '';

        function escHandler(e) {
            if (e.key === 'Escape') {
                close();
            }
        }

        function close(callback) {
            document.removeEventListener('keydown', escHandler);   // ← Always remove
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.remove();
                if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
                if (typeof callback === 'function') callback();
            }, 250);
        }

        // Cancel
        document.getElementById('deleteCancel1').addEventListener('click', () => close());

        // Back
        document.getElementById('deleteBack').addEventListener('click', () => {
            document.getElementById('deleteStep1').hidden = false;
            document.getElementById('deleteStep2').hidden = true;
            document.getElementById('deleteSubtitle').textContent = "We'll send a 6-digit code to verify it's you.";
            document.getElementById('deleteCode').value = '';
            document.getElementById('deleteMessage2').textContent = '';
        });

        // Click outside
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) close();
        });

        // ESC
        document.addEventListener('keydown', escHandler);
      

        // -------- STEP 1: SEND CODE --------
        const sendCodeBtn = document.getElementById('deleteSendCode');
        sendCodeBtn.addEventListener('click', async () => {
            const emailVal = document.getElementById('deleteEmail').value.trim();
            const msg = document.getElementById('deleteMessage1');

            if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
                msg.textContent = 'Please enter a valid email address.';
                return;
            }

            sendCodeBtn.disabled = true;
            sendCodeBtn.textContent = 'Sending...';
            msg.textContent = '';

            try {
                const res = await fetch('http://localhost:3000/api/auth/request-delete-code', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: emailVal })
                });

                const data = await res.json();

                if (!res.ok) {
                    msg.textContent = data.message || 'Could not send code.';
                    return;
                }

                pendingEmail = emailVal;
                document.getElementById('deleteStep1').hidden = true;
                document.getElementById('deleteStep2').hidden = false;
                document.getElementById('deleteSubtitle').textContent = 'Enter the code from the server console.';
                setTimeout(() => document.getElementById('deleteCode')?.focus(), 80);

                document.getElementById('deleteMessage2').textContent =
                    'Code sent! Check the server console (demo).';
                document.getElementById('deleteMessage2').style.color = '#3f882f';

            } catch (err) {
                console.error(err);
                msg.textContent = 'Server error. Please try again.';
            } finally {
                sendCodeBtn.disabled = false;
                sendCodeBtn.textContent = 'Send Code';
            }
        });

        // -------- STEP 2: FINAL DELETE --------
        const finalBtn = document.getElementById('deleteFinal');
        finalBtn.addEventListener('click', async () => {
            const codeVal = document.getElementById('deleteCode').value.trim();
            const msg = document.getElementById('deleteMessage2');

            if (!codeVal || codeVal.length !== 6) {
                msg.style.color = '#b3261e';
                msg.textContent = 'Please enter the 6-digit code.';
                return;
            }

            finalBtn.disabled = true;

            try {
                const res = await fetch('http://localhost:3000/api/auth/verify-delete-code', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: pendingEmail,
                        code: codeVal

                    })
                });

                const data = await res.json();

                if (!res.ok) {
                    msg.style.color = '#b3261e';
                    msg.textContent = data.message || 'Incorrect code. Please try again.';
                    return;

                }

                msg.textContent = '';

            } catch (err) {
                console.error(err);
                msg.style.color = '#b3261e';
                msg.textContent = 'Server error. Please try again.';
                return;

            } finally {
                finalBtn.disabled = false;

            }
             
            // ⬇️ Cute confirmation BEFORE calling delete
            showConfirm({
                title: 'Wait, really?',
                message: "All your diary entries, moods, and memories will be erased forever. Your capy won't remember any of your conversations.",
                confirmText: 'Erase everything',
                cancelText: 'Keep my capy',
                onConfirm: async () => {
                    msg.style.color = '#3f882f';
                    msg.textContent = 'Deleting...';

                    try {
                        const res = await fetch('http://localhost:3000/api/auth/delete-account', {
                            method: 'DELETE',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                email: pendingEmail,
                                code: codeVal
                            })
                        });

                        const data = await res.json();

                        if (!res.ok) {
                            msg.style.color = '#b3261e';
                            msg.textContent = data.message || 'Could not delete account.';
                            return;
                        }

                        // ✅ Success — wipe everything and redirect
                        if (typeof AudioManager !== 'undefined') {
                            AudioManager.stopMusic();
                        }
                        localStorage.clear();

                        close();
                        setTimeout(() => {
                            window.location.replace('../index.html');
                        }, 400);

                    } catch (err) {
                        console.error('Delete error:', err);
                        msg.style.color = '#b3261e';
                        msg.textContent = 'Server error. Please try again.';
                    }
                }
            });
        });
    }


    /* ============================================================
       LOAD SAVED SETTINGS
       ============================================================ */

    loadSettings();

    /* ============================================================
    TOGGLE SWITCHES — Sound Effects & Background Music
    ============================================================ */
    function setupToggleSwitch(btn, settingKey, backendKey) {
        if (!btn) return;

        btn.setAttribute('aria-checked', 'false');
        btn.disabled = true;
        btn.classList.add('is-loading');

        btn.addEventListener('click', () => {
            if (btn.disabled) return;

            const isOn = btn.getAttribute('aria-checked') === 'true';
            const newState = !isOn;

            btn.setAttribute('aria-checked', String(newState));
            localStorage.setItem(settingKey, String(newState));

           
            if (backendKey === 'backgroundMusic' && typeof AudioManager !== 'undefined') {
                AudioManager.syncMusic();
            }

            btn.classList.add('is-animating');
            setTimeout(() => btn.classList.remove('is-animating'), 320);

            if (backendKey) {
                saveSettings({ [backendKey]: newState });
            }
        });
    }

    setupToggleSwitch(soundEffectsBtn, 'capySoundEffects', 'soundEffects');
    setupToggleSwitch(bgMusicBtn, 'capyBackgroundMusic', 'backgroundMusic');

});
