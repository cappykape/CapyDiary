//Google GenAI API
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');
const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// For the Personas and Compression Level
const { CORE_RULES, CAPY_PERSONAS } = require('./personas');
const { getCompressionRules } = require('./compression.js');

//Store AI-generated results in server memory
const diaryResults = [];
const capyDiaryEntries = [];
let nextDiaryEntryId = 1;

//Express server setup
const express = require('express');
const cors = require('cors');

//Initialize Express app
const app = express();
app.use(cors());
app.use(express.json());


/* ============================================================
   PASSWORD RESET CODES (in-memory, demo only)
   ============================================================ */
const passwordResetCodes = {};
// Structure: { "email@example.com": { code: "123456", expiresAt: <timestamp> } }
const CODE_EXPIRY_MS = 10 * 60 * 1000;   // 10 minutes


/* ============================================================
   HELPER — find user by username OR email
   ============================================================ */
function findUser(identifier) {
    if (!global.users) global.users = [];
    if (!identifier) return null;
    const id = identifier.trim();
    return global.users.find(u =>
        u.username === id || u.email === id
    );
}


//TEMP: Server Test
app.get('/', (req, res) => {
    res.send('CapyDiary backend is running');
});


// ============================================================
// CREATE ACCOUNT
// ============================================================
app.post('/register', (req, res) => {
    const { username, email, password } = req.body;

    // 1. Basic presence check
    if (!username || !email || !password) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    // 2. TRIM FIRST — everything below uses trimmed values
    const cleanUsername = username.trim();
    const cleanEmail    = email.trim();

    // 3. Reject empty-after-trim (e.g., user typed only spaces)
    if (!cleanUsername || !cleanEmail) {
        return res.status(400).json({ message: 'Username and email cannot be blank.' });
    }

    // 4. Reject leading/trailing whitespace (optional but recommended)
    if (cleanUsername !== username) {
        return res.status(400).json({ message: 'Username cannot have leading or trailing spaces.' });
    }
    if (cleanEmail !== email) {
        return res.status(400).json({ message: 'Email cannot have leading or trailing spaces.' });
    }

    // 5. Length limits — now on CLEANED values
    if (cleanUsername.length > 20) {
        return res.status(400).json({ message: 'Username must be 20 characters or fewer.' });
    }
    if (cleanUsername.length < 3) {
        return res.status(400).json({ message: 'Username must be at least 3 characters.' });
    }
    if (cleanEmail.length > 254) {
        return res.status(400).json({ message: 'Email is too long.' });
    }
    if (password.length > 128) {
        return res.status(400).json({ message: 'Password must be 128 characters or fewer.' });
    }

    // 6. Password requirements (unchanged — password isn't trimmed since spaces matter)
    if (password.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }
    if (!/[a-z]/.test(password)) {
        return res.status(400).json({ message: 'Password must include a lowercase letter.' });
    }
    if (!/[A-Z]/.test(password)) {
        return res.status(400).json({ message: 'Password must include an uppercase letter.' });
    }
    if (!/[0-9]/.test(password)) {
        return res.status(400).json({ message: 'Password must include a number.' });
    }

    // 7. Check if username or email already exists
    if (!global.users) {
        global.users = [];
    }

    const exists = global.users.find(
        user => user.username === cleanUsername || user.email === cleanEmail
    );

    if (exists) {
        return res.status(409).json({ message: 'Username or email already exists.' });
    }

    // 8. Save CLEANED values to the user store
    global.users.push({
        username: cleanUsername,
        email: cleanEmail,
        password: password,
        setupCompleted: false,
        capySelected: null,
        capyNickname: null
    });

    return res.status(201).json({ message: 'Account created successfully.' });
});


// ============================================================
// LOGIN
// ============================================================
app.post('/login', (req, res) => {
    const { username, email, password } = req.body;

    if (!global.users) {
        global.users = [];
    }

    // Trim everything consistently
    const id = (username || email || '').trim();
    const pw = (password || '').trim();

    if (!id || !pw) {
        return res.status(401).json({ message: 'Invalid username/email or password.' });
    }

    if (pw.length > 128) {
        return res.status(401).json({ message: 'Invalid username/email or password.' });
    }

    // ⬇️ Use the TRIMMED values in the lookup
    const user = global.users.find(u =>
        (u.username === id || u.email === id) &&
        u.password === pw
    );

    if (!user) {
        return res.status(401).json({ message: 'Invalid username/email or password.' });
    }

    return res.status(200).json({
        message: 'Login successful.',
        user: {
            username: user.username,
            email: user.email,
            setupCompleted: user.setupCompleted === true,
            capySelected: user.capySelected ?? null,
            capyNickname: user.capyNickname ?? null
        }
    });
});


// ============================================================
// FORGOT PASSWORD — Request reset code
// ============================================================
app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    if (!global.users) global.users = [];

    const user = global.users.find(u => u.email === email.trim());

    if (!user) {
        return res.status(404).json({ message: 'No account with that email was found.' });
    }

    // Generate a 6-digit code
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + CODE_EXPIRY_MS;

    passwordResetCodes[email.trim()] = { code, expiresAt };

    // 📧 DEMO: log the code to the server console instead of emailing
    console.log('\n========================================');
    console.log('📧 PASSWORD RESET CODE (DEMO)');
    console.log('========================================');
    console.log('Email:', email.trim());
    console.log('Code :', code);
    console.log('Valid: 10 minutes');
    console.log('========================================\n');

    return res.status(200).json({
        message: 'A 6-digit code has been sent. Check the server console (demo).'
    });
});


// ============================================================
// RESET PASSWORD — Verify code and update password
// ============================================================
app.post('/api/auth/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
        return res.status(400).json({ message: 'Please fill in all fields.' });
    }

    const record = passwordResetCodes[email.trim()];

    if (!record) {
        return res.status(400).json({ message: 'No reset code found. Please request a new one.' });
    }

    if (Date.now() > record.expiresAt) {
        delete passwordResetCodes[email.trim()];
        return res.status(400).json({ message: 'Code expired. Please request a new one.' });
    }

    if (record.code !== code.trim()) {
        return res.status(401).json({ message: 'Incorrect code. Please try again.' });
    }

    // Validate new password (same rules as register)
    if (newPassword.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }
    if (newPassword.length > 128) {
        return res.status(400).json({ message: 'Password must be 128 characters or fewer.' });
    }
    if (!/[a-z]/.test(newPassword)) {
        return res.status(400).json({ message: 'Password must include a lowercase letter.' });
    }
    if (!/[A-Z]/.test(newPassword)) {
        return res.status(400).json({ message: 'Password must include an uppercase letter.' });
    }
    if (!/[0-9]/.test(newPassword)) {
        return res.status(400).json({ message: 'Password must include a number.' });
    }

    const user = global.users.find(u => u.email === email.trim());

    if (!user) {
        return res.status(404).json({ message: 'User not found.' });
    }

    // NEW: reject if new password matches the current one
    if (newPassword === user.password) {
        return res.status(400).json({
            message: 'New password must be different from your current password.'
        });
    }

    user.password = newPassword;
    delete passwordResetCodes[email.trim()];

    return res.status(200).json({
        message: 'Password reset successfully. You can now log in.'
    });
});


// ============================================================
// CHECK USERNAME/EMAIL AVAILABILITY
// ============================================================
app.post('/api/user/check-availability', (req, res) => {
    const { username, email } = req.body;

    if (!global.users) global.users = [];

    // Trim consistently
    const cleanUsername = username ? username.trim() : '';
    const cleanEmail    = email ? email.trim() : '';

    const usernameTaken = cleanUsername
        ? global.users.some(u => u.username === cleanUsername)
        : false;

    const emailTaken = cleanEmail
        ? global.users.some(u => u.email === cleanEmail)
        : false;

    return res.status(200).json({
        usernameTaken,
        emailTaken
    });
});

// ============================================================
// SETTINGS BACKEND
// ============================================================

const DEFAULT_SETTINGS = {
    soundEffects: true,
    backgroundMusic: true,
    capyPersonality: 'default',
    diaryCompression: 50
};

// ============================================================
// CHECK CAPY ONBOARDING STATUS
// ============================================================

app.get('/api/onboarding/:username', (req, res) => {
    const user = findUser(req.params.username);

    if (!user) {
        return res.status(404).json({
            message: 'User not found.'
        });
    }

    return res.status(200).json({
        setupCompleted: user.setupCompleted === true,
        capySelected: user.capySelected ?? null,
        capyNickname: user.capyNickname ?? null
    });
});

// ============================================================
// COMPLETE CAPY ONBOARDING
// ============================================================

const VALID_CAPY_IDS = new Set([
    'capy',
    'diva',
    'heartthrob',
    'butler',
    'bubbly',
    'genz'
]);

app.post('/api/onboarding/complete', (req, res) => {
    const { username, capySelected, capyNickname } = req.body;

    // Find the registered user
    const user = findUser(username);

    if (!user) {
        return res.status(404).json({
            message: 'User not found.'
        });
    }

    // Validate the selected Capy
    if (!VALID_CAPY_IDS.has(capySelected)) {
        return res.status(400).json({
            message: 'Please select a valid Capy companion.'
        });
    }

    // Validate the nickname
    if (
        typeof capyNickname !== 'string' ||
        !capyNickname.trim() ||
        capyNickname.trim().length > 30
    ) {
        return res.status(400).json({
            message: 'Please enter a nickname (1–30 characters).'
        });
    }

    // Save the selected Capy
    user.capySelected = capySelected;
    user.capyNickname = capyNickname.trim();
    user.setupCompleted = true;

    // Update the user's Capy personality setting
    if (!user.settings) {
        user.settings = { ...DEFAULT_SETTINGS };
    }

    user.settings.capyPersonality = capySelected;

    return res.status(200).json({
        message: 'Capy companion saved successfully.',
        setupCompleted: true,
        capySelected: user.capySelected,
        capyNickname: user.capyNickname
    });
});

// ---------- GET USER SETTINGS ----------
app.get('/settings/:username', (req, res) => {
    const { username } = req.params;

    if (!global.users) {
        global.users = [];
    }

    const user = findUser(username);

    if (!user) {
        return res.status(404).json({ message: 'User not found.' });
    }

    if (!user.settings) {
        user.settings = { ...DEFAULT_SETTINGS };
    }

    res.status(200).json({
        message: 'Settings loaded successfully.',
        settings: user.settings
    });
});


// ---------- UPDATE USER SETTINGS ----------
app.put('/settings/:username', (req, res) => {
    const { username } = req.params;

    if (!global.users) {
        global.users = [];
    }


    const user = findUser(username);

    if (!user) {
        return res.status(404).json({ message: 'User not found.' });
    }

    if (!user.settings) {
        user.settings = { ...DEFAULT_SETTINGS };
    }

    // SOUND EFFECTS
    if (req.body.soundEffects !== undefined) {
        if (typeof req.body.soundEffects !== 'boolean') {
            return res.status(400).json({ message: 'Invalid sound effects value.' });
        }
        user.settings.soundEffects = req.body.soundEffects;
    }

    // BACKGROUND MUSIC
    if (req.body.backgroundMusic !== undefined) {
        if (typeof req.body.backgroundMusic !== 'boolean') {
            return res.status(400).json({ message: 'Invalid background music value.' });
        }
        user.settings.backgroundMusic = req.body.backgroundMusic;
    }

    // CAPY PERSONALITY
    if (req.body.capyPersonality !== undefined) {
        if (
            typeof req.body.capyPersonality !== 'string' ||
            req.body.capyPersonality.trim() === ''
        ) {
            return res.status(400).json({ message: 'Invalid capy personality.' });
        }
        user.settings.capyPersonality = req.body.capyPersonality.trim();
    }

    // DIARY COMPRESSION
    if (req.body.diaryCompression !== undefined) {
        const compression = Number(req.body.diaryCompression);
        if (
            !Number.isFinite(compression) ||
            compression < 0 ||
            compression > 100
        ) {
            return res.status(400).json({ message: 'Diary compression must be between 0 and 100.' });
        }
        user.settings.diaryCompression = compression;
    }

    res.status(200).json({
        message: 'Settings updated successfully.',
        settings: user.settings
    });
});


// ============================================================
// Gemini AI CHAT Endpoint
// ============================================================
app.post('/api/capy/chat', async (req, res) => {
    try {
        const { username, capyPersonality, history } = req.body;

        if (!Array.isArray(history) || history.length === 0) {
            return res.status(400).json({ message: 'History is required.' });
        }
        if (!username || typeof username !== 'string') {
            return res.status(400).json({ message: 'Username is required.' });
        }

        // Limit the LAST message length (the new one)
        const lastMessage = history[history.length - 1];
        if (lastMessage && lastMessage.text && lastMessage.text.length > 1000) {
            return res.status(400).json({ message: 'Message is too long (max 1000 characters).' });
        }

        const personaKey = capyPersonality ? capyPersonality.toLowerCase() : 'default';
        const personaData = CAPY_PERSONAS[personaKey] || CAPY_PERSONAS.default;

        const systemInstruction = `
${personaData.role}
You are talking to your human, ${username}.

=== CORE RULES (ALWAYS FOLLOW) ===
${CORE_RULES.map(rule => `- ${rule}`).join('\n')}

=== YOUR PERSONALITY ===
${personaData.rules.map(rule => `- ${rule}`).join('\n')}
`;

        const contents = history.map(msg => ({
            role: msg.role === 'model' ? 'model' : 'user',
            parts: [{ text: msg.text }]
        }));

        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            config: { systemInstruction },
            contents
        });

        const reply = response.text;

        if (!reply) {
            return res.status(502).json({ message: 'Gemini did not return a response.' });
        }

        const result = {
            id: Date.now().toString(),
            username,
            reply,
            createdAt: new Date().toISOString()
        };

        diaryResults.push(result);

        return res.status(200).json({
            message: 'Capy replied successfully.',
            result
        });

    } catch (error) {
        console.error('Gemini chat error:', error.message);
        return res.status(500).json({ message: 'Capy could not respond right now.' });
    }
});


// ============================================================
// MOOD DETECTION
// ============================================================
app.post('/api/capy/mood', async (req, res) => {
    try {
        const { text, username } = req.body;

        if (!text || typeof text !== 'string' || !text.trim()) {
            return res.status(400).json({ message: 'Please enter a diary entry.' });
        }

        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: `
Analyze the overall emotion expressed in this diary entry.

Return a JSON object with exactly these fields:
{
  "mood": "MUST be exactly one of these strings: yellow, blue, indigo, red, violet, black, gray, or green",
  "emoji": "one suitable emoji",
  "reason": "a short explanation based only on the text"
}

Use this guide to choose the exact mood color:
- yellow: High energy, major wins, excited, good news, or laughing.
- blue: Casual low-stakes, relaxed, peaceful routines, or wholesome check-ins.
- indigo: Sadness, crying, heartbreak, overwhelmed, or bad news.
- red: Spicy, fuming, venting about annoyances, or rage.
- violet: Unhinged chaos, wild mood swings, absurd stories.
- black: Impending doom, overthinking, panic, dread, heavy anxiety.
- gray: Zombie mode, burnt out, brain fried, zero sleep.
- green: Bittersweet stew, mix of good and bad, balanced, typical average day.

Treat this as an estimate. Return ONLY the valid JSON object.

Diary entry:
${text.trim()}
`
        });

        const rawText = response.text || '';
        const jsonText = rawText
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/, '')
            .trim();

        let moodResult;
        try {
            moodResult = JSON.parse(jsonText);
        } catch {
            return res.status(502).json({ message: 'Gemini returned an invalid mood result.' });
        }

        const result = {
            id: Date.now().toString(),
            username,
            diaryText: text.trim(),
            mood: moodResult.mood,
            emoji: moodResult.emoji,
            reason: moodResult.reason,
            createdAt: new Date().toISOString()
        };

        diaryResults.push(result);

        return res.status(200).json({
            message: 'Mood detected successfully.',
            result
        });

    } catch (error) {
        console.error('Gemini mood error:', error.message);
        return res.status(500).json({ message: 'Unable to detect mood right now.' });
    }
});


// ============================================================
// AI DIARY GENERATION
// ============================================================
app.post('/api/capy/diary', async (req, res) => {
    try {
        const { text, username, mood, compression, capyPersonality } = req.body;

        if (!text || typeof text !== 'string' || !text.trim()) {
            return res.status(400).json({ message: 'Please enter some notes for your diary.' });
        }

        const compressionValue = Number(compression ?? 50);
        if (!Number.isFinite(compressionValue) || compressionValue < 0 || compressionValue > 100) {
            return res.status(400).json({ message: 'Compression must be between 0 and 100.' });
        }

        const personaKey = capyPersonality ? capyPersonality.toLowerCase() : 'default';
        const personaData = CAPY_PERSONAS[personaKey] || CAPY_PERSONAS.default;

        const rules = getCompressionRules(compressionValue, personaData.name, mood);

        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: `
${rules}

Conversation History:
${text.trim()}
`
        });

        const generatedDiary = response.text?.trim();

        if (!generatedDiary) {
            return res.status(502).json({ message: 'Gemini did not generate a diary entry.' });
        }

        const result = {
            id: Date.now().toString(),
            username,
            originalText: text.trim(),
            mood: mood || null,
            compression: compressionValue,
            generatedDiary,
            createdAt: new Date().toISOString()
        };

        diaryResults.push(result);

        return res.status(200).json({
            message: 'Diary generated successfully.',
            result
        });

    } catch (error) {
        console.error('Gemini diary error:', error.message);
        return res.status(500).json({ message: 'Unable to generate a diary entry right now.' });
    }
});


// ============================================================
// CREATE DIARY ENTRY
// ============================================================
app.post('/api/diary', (req, res) => {
    const { username, date, capy, capyNickname, mood, text } = req.body;

    if (
        !username || !date || !capy ||
        !mood || !text ||
        typeof text !== 'string' || !text.trim()
    ) {
        return res.status(400).json({
            message: 'Please provide username, date, capy, mood, and diary text.'
        });
    }


    const foundUser = findUser(username);
    const canonicalUsername = foundUser ? foundUser.username : username.trim();

    const entry = {
        id: String(nextDiaryEntryId++),
        username: canonicalUsername,
        date,
        capy: capy.trim(),
        capyNickname: capyNickname ? capyNickname.trim() : null,
        mood: mood.trim(),
        text: text.trim(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    capyDiaryEntries.push(entry);

    return res.status(201).json({
        message: 'Diary entry created successfully.',
        entry
    });
});


// ============================================================
// GET DIARY ENTRIES (optional date filter)
// ============================================================
app.get('/api/diary', (req, res) => {
    const { username, date } = req.query;

    if (!username || typeof username !== 'string') {
        return res.status(400).json({ message: 'Username is required.' });
    }


    const foundUser = findUser(username);
    const canonicalUsername = foundUser ? foundUser.username : username.trim();

    let entries = capyDiaryEntries.filter(
        entry => entry.username === canonicalUsername
    );

    if (date) {
        entries = entries.filter(entry => entry.date === date);
    }

    entries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    console.log('Matched entries:', entries.length);

    return res.status(200).json({
        message: 'Diary entries loaded successfully.',
        entries
    });
});


// ============================================================
// READ ONE DIARY ENTRY
// ============================================================
app.get('/api/diary/:id', (req, res) => {
    const { username } = req.query;
    const { id } = req.params;

    if (!username || typeof username !== 'string') {
        return res.status(400).json({ message: 'Username is required.' });
    }

    const foundUser = findUser(username);
    const canonicalUsername = foundUser ? foundUser.username : username.trim();

    const entry = capyDiaryEntries.find(
        item => item.id === id && item.username === canonicalUsername
    );

    if (!entry) {
        return res.status(404).json({ message: 'Diary entry not found.' });
    }

    return res.status(200).json({ entry });
});


// ============================================================
// UPDATE DIARY ENTRY
// ============================================================
app.put('/api/diary/:id', (req, res) => {
    const { username, date, capy, mood, text } = req.body;
    const { id } = req.params;

    if (!username || typeof username !== 'string') {
        return res.status(400).json({ message: 'Username is required.' });
    }

    const foundUser = findUser(username);
    const canonicalUsername = foundUser ? foundUser.username : username.trim();

    const entry = capyDiaryEntries.find(
        item => item.id === id && item.username === canonicalUsername
    );

    if (!entry) {
        return res.status(404).json({ message: 'Diary entry not found.' });
    }

    if (date !== undefined) {
        if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({ message: 'Date must use YYYY-MM-DD format.' });
        }
        entry.date = date;
    }

    if (capy !== undefined) {
        if (typeof capy !== 'string' || !capy.trim()) {
            return res.status(400).json({ message: 'Invalid capy name.' });
        }
        entry.capy = capy.trim();
    }

    if (mood !== undefined) {
        if (typeof mood !== 'string' || !mood.trim()) {
            return res.status(400).json({ message: 'Invalid mood.' });
        }
        entry.mood = mood.trim();
    }

    if (text !== undefined) {
        if (typeof text !== 'string' || !text.trim()) {
            return res.status(400).json({ message: 'Diary text cannot be empty.' });
        }
        entry.text = text.trim();
    }

    entry.updatedAt = new Date().toISOString();

    return res.status(200).json({
        message: 'Diary entry updated successfully.',
        entry
    });
});


// ============================================================
// DELETE DIARY ENTRY
// ============================================================
app.delete('/api/diary/:id', (req, res) => {
    const { username } = req.body;
    const { id } = req.params;

    if (!username || typeof username !== 'string') {
        return res.status(400).json({ message: 'Username is required.' });
    }

    const foundUser = findUser(username);
    const canonicalUsername = foundUser ? foundUser.username : username.trim();

    const index = capyDiaryEntries.findIndex(
        item => item.id === id && item.username === canonicalUsername
    );

    if (index === -1) {
        return res.status(404).json({ message: 'Diary entry not found.' });
    }

    capyDiaryEntries.splice(index, 1);

    return res.status(200).json({ message: 'Diary entry deleted successfully.' });
});


// ============================================================
// GET AI-GENERATED DIARY ENTRIES
// ============================================================
app.get('/api/capy/diary/:username', (req, res) => {
    const { username } = req.params;

    const foundUser = findUser(username);
    const canonicalUsername = foundUser ? foundUser.username : username;

    const entries = diaryResults.filter(entry =>
        entry.username === canonicalUsername &&
        entry.generatedDiary
    );

    res.status(200).json({
        message: 'Diary entries loaded successfully.',
        entries
    });
});


// ============================================================
// CHANGE EMAIL
// ============================================================
app.put('/api/user/:username/email', (req, res) => {
    const { username } = req.params;
    const { currentPassword, newEmail } = req.body;

    if (!currentPassword || !newEmail) {
        return res.status(400).json({ message: 'Current password and new email are required.' });
    }

    // Trim the new email
    const cleanEmail = newEmail.trim();

    if (cleanEmail.length > 254) {
        return res.status(400).json({ message: 'Email is too long.' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ message: 'Invalid email format.' });
    }

    const user = findUser(username);
    if (!user) {
        return res.status(404).json({ message: 'User not found.' });
    }

    if (user.password !== currentPassword) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    // Check against trimmed values
    const emailTaken = global.users.find(u =>
        u.email === cleanEmail && u.username !== user.username
    );
    if (emailTaken) {
        return res.status(409).json({ message: 'That email is already in use.' });
    }

    user.email = cleanEmail;

    return res.status(200).json({
        message: 'Email updated successfully.',
        email: user.email
    });
});


// ============================================================
// CHANGE PASSWORD
// ============================================================
app.put('/api/user/:username/password', (req, res) => {
    const { username } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Current and new password are required.' });
    }

    // Validate minimum requirements
    if (newPassword.length > 128) {
        return res.status(400).json({ message: 'Password must be 128 characters or fewer.' });
    }
    if (!/[a-z]/.test(newPassword)) {
        return res.status(400).json({ message: 'Password must include a lowercase letter.' });
    }
    if (!/[A-Z]/.test(newPassword)) {
        return res.status(400).json({ message: 'Password must include an uppercase letter.' });
    }
    if (!/[0-9]/.test(newPassword)) {
        return res.status(400).json({ message: 'Password must include a number.' });
    }

    if (currentPassword === newPassword) {
        return res.status(400).json({ message: 'New password must be different from the current one.' });
    }

    if (!global.users) global.users = [];

    const user = findUser(username);

    if (!user) {
        return res.status(404).json({ message: 'User not found.' });
    }

    if (user.password !== currentPassword) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;


    return res.status(200).json({
        message: 'Password updated successfully.'
    });
    
});


/* ============================================================
   DELETE ACCOUNT CODES (in-memory, demo only)
   ============================================================ */
const deleteAccountCodes = {};
// Structure: { "email@example.com": { code: "123456", expiresAt: <timestamp> } }


// ============================================================
// REQUEST DELETE ACCOUNT CODE
// ============================================================
app.post('/api/auth/request-delete-code', (req, res) => {
    const { email } = req.body;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    if (!global.users) global.users = [];

    const user = global.users.find(u => u.email === email.trim());
    if (!user) {
        return res.status(404).json({ message: 'No account with that email was found.' });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + CODE_EXPIRY_MS;

    deleteAccountCodes[email.trim()] = { code, expiresAt };

    console.log('\n========================================');
    console.log('🗑️  DELETE ACCOUNT CODE (DEMO)');
    console.log('========================================');
    console.log('Email:', email.trim());
    console.log('Code :', code);
    console.log('Valid: 10 minutes');
    console.log('========================================\n');

    return res.status(200).json({
        message: 'A 6-digit code has been sent. Check the server console (demo).'
    });
});


// ============================================================
// DELETE ACCOUNT (verify code + erase all user data)
// ============================================================
app.delete('/api/auth/delete-account', (req, res) => {
    const { email, code } = req.body;

    if (!email || !code) {
        return res.status(400).json({ message: 'Email and code are required.' });
    }

    const record = deleteAccountCodes[email.trim()];

    if (!record) {
        return res.status(400).json({ message: 'No delete code found. Please request a new one.' });
    }

    if (Date.now() > record.expiresAt) {
        delete deleteAccountCodes[email.trim()];
        return res.status(400).json({ message: 'Code expired. Please request a new one.' });
    }

    if (record.code !== code.trim()) {
        return res.status(401).json({ message: 'Incorrect code. Please try again.' });
    }

    if (!global.users) global.users = [];
    const user = global.users.find(u => u.email === email.trim());

    if (!user) {
        return res.status(404).json({ message: 'User not found.' });
    }

    // Delete user's diary entries
    for (let i = capyDiaryEntries.length - 1; i >= 0; i--) {
        if (capyDiaryEntries[i].username === user.username) {
            capyDiaryEntries.splice(i, 1);
        }
    }

    // Delete user's AI chat/mood/diary results
    for (let i = diaryResults.length - 1; i >= 0; i--) {
        if (diaryResults[i].username === user.username) {
            diaryResults.splice(i, 1);
        }
    }

    // Delete the user itself
    const userIndex = global.users.indexOf(user);
    if (userIndex > -1) global.users.splice(userIndex, 1);

    // Clean up the code
    delete deleteAccountCodes[email.trim()];

    console.log(`✅ Account deleted: ${user.username} (${user.email})`);

    return res.status(200).json({
        message: 'Account deleted successfully.'
    });
});


// ============================================================
// DELETE ACCOUNT (verify code + erase all user data) 
// ============================================================
app.post('/api/auth/verify-delete-code', (req, res) => {
    const { email, code } = req.body;

    if (typeof email !== 'string' || typeof code !== 'string') {
        return res.status(400).json({ message: 'Email and code are required.' });
    }

    const record = deleteAccountCodes[email.trim()];

    if (!record) {
        return res.status(400).json({ message: 'Please request a code first.' });
    }

    if (Date.now() > record.expiresAt) {
        return res.status(400).json({ message: 'Code expired. Please request a new one.' });
    }

    if (record.code !== code.trim()) {
        return res.status(401).json({ message: 'Incorrect code. Please try again.' });
    }

    return res.json({ message: 'Code verified.' });
});


// ============================================================
// START SERVER
// ============================================================
app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
});
