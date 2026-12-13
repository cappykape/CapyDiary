/* ============================================================
   CREATE ACCOUNT: Frontend validation
   ============================================================ */

const createAccountForm  = document.getElementById('createAccountForm');
const newUsername        = document.getElementById('newUsername');
const email              = document.getElementById('email');
const newPassword        = document.getElementById('newPassword');
const toggleNewPassword  = document.getElementById('toggleNewPassword');
const createMessage      = document.getElementById('createMessage');
const agreeTerms         = document.getElementById('agreeTerms');
const passwordStrengthEl = document.getElementById('passwordStrength');


/* ============================================================
   HELPERS
   ============================================================ */
function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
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
   LIVE PASSWORD STRENGTH
   ============================================================ */
const passwordStrengthFill  = document.getElementById('passwordStrengthFill');
const passwordStrengthLabel = document.getElementById('passwordStrengthLabel');

if (newPassword && passwordStrengthEl) {
    newPassword.addEventListener('input', () => {
        const result = getPasswordStrength(newPassword.value);

        if (result.level === 'empty') {
            passwordStrengthEl.className = 'password-strength';
            if (passwordStrengthFill)  passwordStrengthFill.style.width = '0%';
            if (passwordStrengthLabel) passwordStrengthLabel.textContent = '';
            return;
        }

        passwordStrengthEl.className = `password-strength is-${result.level}`;
        if (passwordStrengthFill)  passwordStrengthFill.style.width = `${result.percent}%`;
        if (passwordStrengthLabel) passwordStrengthLabel.textContent = result.label;
    });
}

/* =============================================================
   SHOW / HIDE PASSWORD
   ============================================================= */
toggleNewPassword.addEventListener('click', () => {
    const hidden = newPassword.type === 'password';
    newPassword.type = hidden ? 'text' : 'password';
    toggleNewPassword.textContent = hidden ? 'Hide' : 'Show';
    toggleNewPassword.setAttribute(
        'aria-label',
        hidden ? 'Hide password' : 'Show password'
    );
});


/* ============================================================
   LIVE AVAILABILITY CHECK (queries the backend)
   ============================================================ */

let availabilityTimer = null;
async function checkAvailability(field) {
    const usernameVal = newUsername ? newUsername.value.trim() : '';
    const emailVal    = email ? email.value.trim() : '';

    if (!usernameVal && !emailVal) return;

    // ────────────────────────────────────────────────────────
    // LOCAL VALIDATION reject invalid input BEFORE hitting backend
    // ────────────────────────────────────────────────────────

    if (field === 'username' && usernameVal) {
        if (usernameVal.length < 3) {
            createMessage.textContent = 'Username must be at least 3 characters.';
            createMessage.style.color = '#b3261e';
            return;
        }
        if (usernameVal.length > 20) {
            createMessage.textContent = `Username must be 20 characters or fewer (currently ${usernameVal.length}).`;
            createMessage.style.color = '#b3261e';
            return;
        }
        if (/\s/.test(usernameVal)) {
            createMessage.textContent = 'Username cannot contain spaces.';
            createMessage.style.color = '#b3261e';
            return;
        }
    }

    if (field === 'email' && emailVal) {
        if (emailVal.length > 254) {
            createMessage.textContent = 'Email is too long (max 254 characters).';
            createMessage.style.color = '#b3261e';
            return;
        }
        if (!isValidEmail(emailVal)) {
            createMessage.textContent = 'Invalid email format. Please try again.';
            createMessage.style.color = '#b3261e';
            return;
        }
    }

    // ────────────────────────────────────────────────────────
    // BACKEND CHECK  only runs if input passed local validation
    // ────────────────────────────────────────────────────────

    try {
        const res = await fetch('http://localhost:3000/api/user/check-availability', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: field === 'username' ? usernameVal : undefined,
                email:    field === 'email'    ? emailVal    : undefined
            })
        });

        if (!res.ok) return;

        const data = await res.json();

        if (field === 'username' && usernameVal) {
            if (data.usernameTaken) {
                createMessage.textContent = 'Username is already taken. Try another.';
                createMessage.style.color = '#b3261e';
            } else {
                createMessage.textContent = `Username "${usernameVal}" is available!`;
                createMessage.style.color = '#3f882f';
            }
        }

        if (field === 'email' && emailVal) {
            if (data.emailTaken) {
                createMessage.textContent = 'This email is already registered. Try another.';
                createMessage.style.color = '#b3261e';
            } else {
                createMessage.textContent = 'Email looks good!';
                createMessage.style.color = '#3f882f';
            }
        }
    } catch (err) {
        console.error('Availability check failed:', err);
    }
} 


/* ============================================================
   DEBOUNCED TRIGGERS 
   ============================================================ */

function scheduleCheck(field) {
    clearTimeout(availabilityTimer);
    availabilityTimer = setTimeout(() => checkAvailability(field), 400);
}

if (newUsername) {
    newUsername.addEventListener('input', () => scheduleCheck('username'));
    newUsername.addEventListener('blur',  () => checkAvailability('username'));
}

if (email) {
    email.addEventListener('input', () => scheduleCheck('email'));
    email.addEventListener('blur',  () => checkAvailability('email'));
}

/* =============================================================
   SUBMIT
   ============================================================= */
createAccountForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const usernameVal = newUsername.value.trim();
    const emailVal    = email.value.trim();
    const passwordVal = newPassword.value.trim();

    // 1. Empty check
    if (!usernameVal || !emailVal || !passwordVal) {
        createMessage.textContent = 'Please complete all fields before continuing.';
        createMessage.style.color = '#b3261e';
        return;
    }

    // 2. Email format
    if (!isValidEmail(emailVal)) {
        createMessage.textContent = 'Invalid email format. Please try again.';
        createMessage.style.color = '#b3261e';
        return;
    }

    // 3. Password strength
    const strength = getPasswordStrength(passwordVal);
    if (strength.level === 'weak') {
        createMessage.textContent = 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and numbers.';
        createMessage.style.color = '#b3261e';
        return;
    }

    // 4. Terms accepted
    if (!agreeTerms.checked) {
        createMessage.textContent = 'You must agree to the Terms and Conditions to create an account.';
        createMessage.style.color = '#b3261e';
        return;
    }

    // 5. Send to backend
    createMessage.textContent = '';

    fetch('http://localhost:3000/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: usernameVal,
            email: emailVal,
            password: passwordVal
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.message === 'Account created successfully.') {
            localStorage.setItem('capyDiaryUsername', usernameVal);
            localStorage.setItem('capyDiaryEmail', emailVal);
            localStorage.setItem('capyDiaryUser', usernameVal);

            // Reset audio to backend defaults for new accounts
            localStorage.setItem('capyBackgroundMusic', 'true');
            localStorage.setItem('capySoundEffects', 'true');

            window.location.replace('capy-selection.html');
        } 
    else {
            createMessage.textContent = data.message;
            createMessage.style.color = '#b3261e';
        }
    })
    .catch(error => {
        console.error('Error:', error);
        createMessage.textContent = 'Server error. Please try again.';
        createMessage.style.color = '#b3261e';
    });
});

/* =============================================================
   CHECKBOX KEYBOARD ACCESSIBILITY
   ============================================================= */
if (agreeTerms) {
    agreeTerms.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            agreeTerms.checked = !agreeTerms.checked;
            agreeTerms.dispatchEvent(new Event('change', { bubbles: true }));
        }
    });
}