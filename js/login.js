/* ============================================================
   LOGIN — Frontend validation only
   ============================================================ */

const loginForm     = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const togglePassword = document.getElementById('togglePassword');
const loginMessage  = document.getElementById('loginMessage');
const forgotPassword = document.getElementById('forgotPassword');
const signupLink    = document.getElementById('signupLink');


/* ============================================================
   HELPERS (add if missing)
   ============================================================ */
function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function getPasswordStrength(password) {
    if (!password) return { level: 'empty', percent: 0, label: '' };

    const hasLength = password.length >= 8;
    const hasLower  = /[a-z]/.test(password);
    const hasUpper  = /[A-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSymbol = /[^a-zA-Z0-9]/.test(password);

    const missing = [];
    if (!hasLength) missing.push('8+ characters');
    if (!hasLower)  missing.push('lowercase');
    if (!hasUpper)  missing.push('uppercase');
    if (!hasNumber) missing.push('a number');

    if (missing.length > 0) {
        return {
            level: 'weak',
            percent: Math.min(30, Math.round((password.length / 8) * 30)),
            label: `Missing: ${missing.join(', ')}`
        };
    }

    let score = 4;
    if (hasSymbol) score++;
    if (password.length >= 12) score++;

    if (score <= 4) return { level: 'medium', percent: 70, label: 'Medium — add a symbol or 12+ characters' };
    return { level: 'strong', percent: 100, label: 'Strong password 💪' };
}

/* ------------------------------------------------------------
   SHOW / HIDE PASSWORD
   ------------------------------------------------------------ */
togglePassword.addEventListener('click', () => {
    const hidden = passwordInput.type === 'password';
    passwordInput.type = hidden ? 'text' : 'password';
    togglePassword.textContent = hidden ? 'Hide' : 'Show';
    togglePassword.setAttribute(
        'aria-label',
        hidden ? 'Hide password' : 'Show password'
    );
});


/* ------------------------------------------------------------
   SUBMIT Backend login
   ------------------------------------------------------------ */
loginForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();

    // 1. Empty check
    if (!username || !password) {
        loginMessage.textContent = 'Please enter your username/email and password.';
        loginMessage.style.color = '#b3261e';
        return;
    }

    // 2. Send login request to backend
    fetch('http://localhost:3000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: username,
            email: username,
            password: password
        })
    })
    .then(response => response.json())
    .then(data => {
        console.log('Backend login response:', data);

        if (data.message === 'Login successful.') {
            loginMessage.textContent = '';

            // Save the ACTUAL username from backend (not the email typed in)
            const actualUsername = data.user?.username || username;
            localStorage.setItem('capyDiaryUser', actualUsername);

            // Save the user's onboarding status
            const setupCompleted = data.user?.setupCompleted === true;

            localStorage.setItem('capySetupCompleted', String(setupCompleted));

            if (setupCompleted) {
                localStorage.setItem('capySelected', data.user.capySelected);
                localStorage.setItem('capyNickname', data.user.capyNickname);
            } else {
                localStorage.removeItem('capySelected');
                localStorage.removeItem('capyNickname');
                localStorage.removeItem('capyAvatar');
            }

            if (data.user?.email) {
                localStorage.setItem('capyDiaryEmail', data.user.email);
            }

            // sync audio settings BEFORE redirecting
            fetch(`http://localhost:3000/settings/${encodeURIComponent(actualUsername)}`)
                .then(r => r.json())
                .then(settingsData => {
                    if (settingsData.settings) {
                        localStorage.setItem(
                            'capyBackgroundMusic',
                            String(settingsData.settings.backgroundMusic === true)
                        );
                        localStorage.setItem(
                            'capySoundEffects',
                            String(settingsData.settings.soundEffects === true)
                        );
                    }
                })
                .catch(err => console.warn('Could not sync audio settings:', err))
                .finally(() => {
                    window.location.replace(
                        setupCompleted ? 'home.html' : 'capy-selection.html'
                    );
                });

        } else {
            // show error message on failed login
            loginMessage.textContent = data.message || 'Invalid username/email or password.';
            loginMessage.style.color = '#b3261e';
        }
    })
    .catch(error => {
        console.error('Error:', error);
        loginMessage.textContent = 'Server error. Please try again.';
        loginMessage.style.color = '#b3261e';
    });
});


/* ============================================================
   FORGOT PASSWORD MODAL
   ============================================================ */
const forgotModal      = document.getElementById('forgotModal');
const forgotStep1      = document.getElementById('forgotStep1');
const forgotStep2      = document.getElementById('forgotStep2');
const forgotEmail      = document.getElementById('forgotEmail');
const forgotCode       = document.getElementById('forgotCode');
const forgotNewPassword = document.getElementById('forgotNewPassword');
const forgotMessage1   = document.getElementById('forgotMessage1');
const forgotMessage2   = document.getElementById('forgotMessage2');
const forgotSendCode   = document.getElementById('forgotSendCode');
const forgotReset      = document.getElementById('forgotReset');
const forgotCancel1    = document.getElementById('forgotCancel1');
const forgotBack       = document.getElementById('forgotBack');
const forgotStrength   = document.getElementById('forgotStrength');

let forgotTargetEmail = '';

function openForgotModal() {
    forgotStep1.hidden = false;
    forgotStep2.hidden = true;
    forgotEmail.value = '';
    forgotEmail.disabled = false;
    forgotCode.value = '';
    forgotCode.disabled = false;
    forgotNewPassword.value = '';
    forgotMessage1.textContent = '';
    forgotMessage2.textContent = '';
    forgotStrength.className = 'password-strength';
    forgotStrength.querySelector('.password-strength-fill').style.width = '0%';
    forgotStrength.querySelector('.password-strength-label').textContent = '';
    forgotTargetEmail = '';

    forgotReset.disabled = false;  
    forgotReset.textContent = 'Reset Password';

    forgotModal.hidden = false;
    requestAnimationFrame(() => forgotModal.classList.add('show'));
    setTimeout(() => forgotEmail.focus(), 80);
}

function closeForgotModal() {
    forgotModal.classList.remove('show');
    setTimeout(() => { forgotModal.hidden = true; }, 250);
}

// Open modal
forgotPassword.addEventListener('click', (e) => {
    e.preventDefault();
    openForgotModal();
});

// Cancel
forgotCancel1.addEventListener('click', closeForgotModal);

// Back (return to step 1)
forgotBack.addEventListener('click', () => {
    forgotStep1.hidden = false;
    forgotStep2.hidden = true;
    forgotMessage2.textContent = '';
    forgotCode.disabled = false;              
    forgotNewPassword.disabled = false;      
    forgotReset.disabled = false;            
    forgotReset.textContent = 'Reset Password'; 
});

// Click outside to close
forgotModal.addEventListener('click', (e) => {
    if (e.target === forgotModal) closeForgotModal();
});

// ESC key to close
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !forgotModal.hidden) closeForgotModal();
});

/* ---------- STEP 1: SEND CODE ---------- */
forgotSendCode.addEventListener('click', async () => {
    const emailVal = forgotEmail.value.trim();

    if (!isValidEmail(emailVal)) {
        forgotMessage1.textContent = 'Please enter a valid email address.';
        forgotMessage1.style.color = '#b3261e';
        return;
    }

    forgotSendCode.disabled = true;
    forgotSendCode.textContent = 'Sending...';
    forgotMessage1.textContent = '';

    try {
        const res = await fetch('http://localhost:3000/api/auth/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: emailVal })
        });

        const data = await res.json();

        if (!res.ok) {
            forgotMessage1.textContent = data.message || 'Could not send code.';
            forgotMessage1.style.color = '#b3261e';
            return;
        }

        forgotTargetEmail = emailVal;

        // Move to step 2
        forgotStep1.hidden = true;
        forgotStep2.hidden = false;
        setTimeout(() => forgotCode.focus(), 80);

        // Info message
        forgotMessage2.textContent = 'Code sent! Check the server console (demo).';
        forgotMessage2.style.color = '#3f882f';

    } catch (err) {
        console.error('Forgot password error:', err);
        forgotMessage1.textContent = 'Server error. Please try again.';
        forgotMessage1.style.color = '#b3261e';
    } finally {
        forgotSendCode.disabled = false;
        forgotSendCode.textContent = 'Send Code';
    }
});

/* ---------- LIVE PASSWORD STRENGTH ---------- */
forgotNewPassword.addEventListener('input', () => {
    const result = getPasswordStrength(forgotNewPassword.value);
    const fill = forgotStrength.querySelector('.password-strength-fill');
    const label = forgotStrength.querySelector('.password-strength-label');

    if (result.level === 'empty') {
        forgotStrength.className = 'password-strength';
        fill.style.width = '0%';
        label.textContent = '';
        return;
    }

    forgotStrength.className = `password-strength is-${result.level}`;
    fill.style.width = `${result.percent}%`;
    label.textContent = result.label;
});

/* ---------- STEP 2: RESET PASSWORD ---------- */
forgotReset.addEventListener('click', async () => {
    const codeVal = forgotCode.value.trim();
    const pwVal   = forgotNewPassword.value;

    if (!codeVal || codeVal.length !== 6) {
        forgotMessage2.textContent = 'Please enter the 6-digit code.';
        forgotMessage2.style.color = '#b3261e';
        return;
    }
    if (!pwVal) {
        forgotMessage2.textContent = 'Please enter a new password.';
        forgotMessage2.style.color = '#b3261e';
        return;
    }

    const strength = getPasswordStrength(pwVal);
    if (strength.level === 'weak') {
        forgotMessage2.textContent = 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and numbers.';
        forgotMessage2.style.color = '#b3261e';
        return;
    }

    forgotReset.disabled = true;
    forgotReset.textContent = 'Resetting...';
    forgotMessage2.textContent = '';

    try {
        const res = await fetch('http://localhost:3000/api/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: forgotTargetEmail,
                code: codeVal,
                newPassword: pwVal
            })
        });

        const data = await res.json();

        if (!res.ok) {
            forgotMessage2.textContent = data.message || 'Could not reset password.';
            forgotMessage2.style.color = '#b3261e';
            // Re-enable ONLY on failure
            forgotReset.disabled = false;
            forgotReset.textContent = 'Reset Password';
            return;
        }

        // ✅ Success — lock everything down so no second request can fire
        forgotMessage2.textContent = 'Password reset! You can now log in. ✅';
        forgotMessage2.style.color = '#3f882f';

        forgotReset.textContent = 'Done';
        forgotReset.disabled = true;
        forgotCode.disabled = true;
        forgotNewPassword.disabled = true;

        setTimeout(closeForgotModal, 1500);

    } catch (err) {
        console.error('Reset password error:', err);
        forgotMessage2.textContent = 'Server error. Please try again.';
        forgotMessage2.style.color = '#b3261e';
        // Re-enable on error
        forgotReset.disabled = false;
        forgotReset.textContent = 'Reset Password';
    }
    
});

/* ------------------------------------------------------------
   CREATE ACCOUNT: redirect
   ------------------------------------------------------------ */
signupLink.addEventListener('click', (event) => {
    event.preventDefault();
    window.location.href = 'create-account.html';
});