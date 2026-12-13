/* ============================================================
   WAKE CAPY: FRONTEND ONLY
   Static chat replies + hardcoded capy profile.
   TODO: Fetch selected capy & tone from storage/backend.
   ============================================================ */


/* ============================================================
   AUTH GUARD
   ============================================================ */
    (function authGuard() {
        const isLoggedIn = !!localStorage.getItem('capyDiaryUser');
        if (!isLoggedIn) {
            window.location.replace('../index.html');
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
            window.location.replace('../index.html');
        }
    });


document.addEventListener('DOMContentLoaded', () => {

    /* ============================================================
       BACK BUTTON
       ============================================================ */
    const btnLeft = document.getElementById('btnLeft');

    if (btnLeft) {
        btnLeft.addEventListener('click', () => {
            setTimeout(() => {
                window.location.href = 'home.html';
            }, 150);
        });
    }


    /* ============================================================
       CHAT — Frontend only
       ============================================================ */
    const chatMessages = document.getElementById('chatMessages');
    const chatInput    = document.getElementById('chatInput');
    const sendBtn      = document.getElementById('sendBtn');

    function trackMessage(sender, text) {
        conversation.push({
            sender,
            text,
            time: new Date().toISOString()
        });

        sessionSaved = false;
    }

    // Dynamic Capy Avatar and Personality
    const CAPY_AVATAR = localStorage.getItem('capyAvatar') || '../Final-Assets/Capy-Variations/Capy.png';
    const CAPY_PERSONALITY = localStorage.getItem('capySelected') || 'default';

    //Typing animation duration (3 seconds)
    const TYPING_DELAY = 3000;

    //Placeholder replies
    const PLACEHOLDER_REPLIES = [
        "Ughhh, fine. How can I help?",
        "Okayyy, spill. What happened?",
        "Ugh, what do you want to know now?",
        "Go onnn. What happened next?",
        "Do you want me to help, or are we just going to sit here suffering?",
        "What are we working on? And please, make it interesting.",
        "Ugh, do I really have to explain it? Fine. What part confused you?",
        "I'm listening. Go ahead. 🙄",
        "Okay, what's the plan now? Try not to make it complicated.",
        "Ugh, fine. Let's figure it out together.",
        "Seriously? Okay, tell me what happened.",
        "Alright, bestie. What's the problem this time?",
        "Ughhh, another problem? Fine. Hand it over.",
        "Okay, I'm awake. What do you need?",
        "Go ahead. I'm already here, apparently.",
        "What's confusing you now? Don't be shy.",
        "Ugh, okay. Start from the beginning because clearly we're doing this the hard way.",
        "Tell me everything. And don't skip the messy parts.",
        "Alright, genius. What are we trying to accomplish?",
        "Fine. Show me what you've got. 🙄"
    ];


    /* ============================================================
       CREATE MESSAGE ROW (avatar + bubble)
       ============================================================ */
    function createMessageRow(sender, text) {
        const row = document.createElement('div');
        row.className = `chat-message-row ${sender}`;

        // Avatar (only for capy)
        if (sender === 'capy') {
            const avatar = document.createElement('img');
            avatar.src = CAPY_AVATAR;
            avatar.alt = '';
            avatar.className = 'chat-avatar';
            row.appendChild(avatar);
        }

        // Bubble
        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble';
        bubble.textContent = text;
        row.appendChild(bubble);

        return row;
    }


    /* ============================================================
       SAVE ACTIVE CHAT
       ============================================================ */
    function saveActiveChat() {
        const bubbles = Array.from(chatMessages.children)
            .filter(row => row.id !== 'typingIndicator')
            .map(row => {
                return {
                    sender: row.classList.contains('capy') ? 'capy' : 'user',
                    text: row.querySelector('.chat-bubble')?.textContent || ''
                };
            });
        localStorage.setItem('capyActiveChat', JSON.stringify(bubbles));
    }

    /* ============================================================
       APPEND MESSAGE
       ============================================================ */
    // Added a 'save' parameter so we don't infinitely re-save while loading
    function appendMessage(sender, text, save = true) {
        const row = createMessageRow(sender, text);
        chatMessages.appendChild(row);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        if (save) saveActiveChat();
    }


    /* ============================================================
       TYPING INDICATOR — SHOW
       ============================================================ */
    function showTyping() {
        const row = document.createElement('div');
        row.className = 'chat-message-row capy';
        row.id = 'typingIndicator';

        // Avatar
        const avatar = document.createElement('img');
        avatar.src = CAPY_AVATAR;
        avatar.alt = '';
        avatar.className = 'chat-avatar';
        row.appendChild(avatar);

        // Bubble: "Capy is typing" text + dots
        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble typing-bubble';
        // Split "Capy is typing" into per-letter spans for the wave animation
        const labelText = 'Capy is typing';
        const labelLetters = labelText.split('').map((char, i) => {
            const display = char === ' ' ? '&nbsp;' : char;
            return `<span class="typing-letter" style="animation-delay: ${i * 0.06}s">${display}</span>`;
        }).join('');

        bubble.innerHTML = `
            <span class="typing-label">${labelLetters}</span>
            <span class="typing-dots">
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
            </span>
        `;
        row.appendChild(bubble);

        chatMessages.appendChild(row);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Announce to screen readers
        announceToScreenReader('Capy is typing');

        return row;
    }

    /* ============================================================
       TYPING INDICATOR — HIDE
       ============================================================ */
    function hideTyping() {
        const typing = document.getElementById('typingIndicator');
        if (typing) typing.remove();
    }


    /* ============================================================
    SEND MESSAGE
    ============================================================ */
    async function sendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    appendMessage('user', text);
    announceToScreenReader(`You said: ${text}`);

    chatInput.value = '';
    chatInput.focus();

    // 🔊 Play send sound
    AudioManager.send();

    showTyping();

    const username = localStorage.getItem('capyDiaryUser');

    const history = Array.from(chatMessages.children)
        .filter(row => row.id !== 'typingIndicator')
        .map(row => ({
            role: row.classList.contains('capy') ? 'model' : 'user',
            text: row.querySelector('.chat-bubble')?.textContent || ''
        }))
        .filter(msg => msg.text.trim() !== '');

    try {
        const response = await fetch('http://localhost:3000/api/capy/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                history,
                username,
                capyPersonality: CAPY_PERSONALITY
            })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Request failed.');

        const reply = data.result.reply;

        hideTyping();
        appendMessage('capy', reply);
        announceToScreenReader(`Capy says: ${reply}`);

        // 🔔 Play receive sound
        AudioManager.receive();

    } catch (error) {
        console.error('Capy AI error:', error);

        AudioManager.error();
        hideTyping();

        appendMessage(
            'capy',
            "Oops! Can't reach my AI brain right now. 🙈 Give it a few seconds and try again!"
        );
    }
}

    /* ============================================================
       EVENT LISTENERS
       ============================================================ */
    if (sendBtn && chatInput) {
        sendBtn.addEventListener('click', sendMessage);

        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                sendMessage();
            }
        });
    }


    /* ============================================================
       LOAD SAVED CHAT OR SHOW DYNAMIC WELCOME MESSAGE
       ============================================================ */
    const welcomeMessages = {
        'capy': "Hi there! I'm Capy. How was your day today? I'd love to hear all about it.",
        'diva': "Well? I'm your CapyDiva. How was your day? And don't say 'fine.' 🙄",
        'heartthrob': "Hey there, good looking. I'm Heartthrob Capy. Tell me about your day. 😉",
        'butler': "Greetings, my liege. I am your Butler Capy. How may I assist you today? ☕",
        'bubbly': "OMG hiiii!! 🌸 I'm Bubbly Capy! Tell me EVERYTHING about your day! ✨",
        'genz': "yo. i'm genz capy. how was your day? spill the tea rn. 🍵",
        'default': "Hello! I'm your Capy. How was your day?"
    };

    const savedChat = JSON.parse(localStorage.getItem('capyActiveChat')) || [];

    if (savedChat.length > 0) {
        // Load the existing conversation immediately (save=false to prevent redundant saving)
        savedChat.forEach(msg => appendMessage(msg.sender, msg.text, false));
    } else {
        // No saved chat, start a fresh conversation
        setTimeout(() => {
            const greeting = welcomeMessages[CAPY_PERSONALITY] || welcomeMessages['default'];
            appendMessage('capy', greeting, true);
        }, 500);
    }

    /* ============================================================
       SCREEN READER ANNOUNCER
       ============================================================ */
    function announceToScreenReader(message) {
        let announcer = document.getElementById('sr-announcer');

        if (!announcer) {
            announcer = document.createElement('div');
            announcer.id = 'sr-announcer';
            announcer.setAttribute('aria-live', 'polite');
            announcer.setAttribute('aria-atomic', 'true');
            announcer.className = 'sr-only';
            document.body.appendChild(announcer);
        }

        announcer.textContent = '';

        setTimeout(() => {
            announcer.textContent = message;
        }, 100);
    }

    const charCount = document.getElementById('charCount');


/* ============================================================
         CHARACTER COUNT
    ============================================================ */
    if (chatInput && charCount) {
        chatInput.addEventListener('input', () => {
            const len = chatInput.value.length;
            charCount.textContent = `${len}/1000`;

            // Turn red when approaching the limit
            if (len > 900) {
                charCount.classList.add('is-warning');
            } else {
                charCount.classList.remove('is-warning');
            }
        });
    }

    /* ============================================================
    END SESSION — confirmation + backend diary generation
    ============================================================ */
    const endSessionBtn = document.getElementById('endSessionBtn');

    if (endSessionBtn) {
        endSessionBtn.addEventListener('click', () => {

            // Fetch the nickname the user picked
            const capyNickname = localStorage.getItem('capyNickname') || 'your Capy';

            // Show confirmation first
            showConfirm({
                title: "End today's session?",
                message: `Ready to say goodbye? ${capyNickname} will write your diary entry for today.`,
                confirmText: 'Yes, end session',
                cancelText: 'Not yet',
                onConfirm: async () => {

                    // 1. Gather all the chat bubbles currently on the screen
                    const rawChat = Array.from(chatMessages.children)
                        .map(row => {
                            if (row.id === 'typingIndicator') return '';
                            const isCapy = row.classList.contains('capy');
                            const text = row.querySelector('.chat-bubble')?.textContent || '';
                            return (isCapy ? CAPY_PERSONALITY : 'User') + ': ' + text;
                        })
                        .filter(text => text.trim() !== '')
                        .join('\n');

                    if (!rawChat.trim()) {
                        alert("You haven't chatted enough to write a diary!");
                        return;
                    }

                    // 2. Update button state
                    endSessionBtn.textContent = "Writing Diary...";
                    endSessionBtn.disabled = true;

                    const username    = localStorage.getItem('capyDiaryUser');
                    const compression = localStorage.getItem('diaryCompression') || 50;

                    try {
                        // 3. Send chat to AI Diary endpoint
                        const diaryRes = await fetch('http://localhost:3000/api/capy/diary', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                text: rawChat,
                                username: username,
                                compression: compression,
                                capyPersonality: CAPY_PERSONALITY
                            })
                        });

                        const diaryData = await diaryRes.json();
                        if (!diaryRes.ok) throw new Error(diaryData.message);

                        // 4. Detect mood of the generated diary
                        let detectedMood = 'green';
                        try {
                            const moodRes = await fetch('http://localhost:3000/api/capy/mood', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    text: diaryData.result.generatedDiary,
                                    username: username
                                })
                            });
                            const moodData = await moodRes.json();
                            if (moodRes.ok && moodData.result && moodData.result.mood) {
                                detectedMood = moodData.result.mood.toLowerCase();
                            }
                        } catch (moodErr) {
                            console.error('Mood detection failed, using default.', moodErr);
                        }

                        // 5. Save the diary entry
                        await fetch('http://localhost:3000/api/diary', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                username: username,
                                date: new Date().toISOString().split('T')[0],
                                capy: CAPY_PERSONALITY,
                                capyNickname: localStorage.getItem('capyNickname'),
                                mood: detectedMood,
                                text: diaryData.result.generatedDiary
                            })
                        });

                        // 6. Clear the active chat
                        localStorage.removeItem('capyActiveChat');

                        // 7. Go to diary page
                        window.location.replace('capys-diary.html');

                    } catch (err) {
                        console.error('Diary synthesis error:', err);
                        alert("Failed to write the diary. Please check the backend.");

                        endSessionBtn.textContent = "End Session & Write Diary";
                        endSessionBtn.disabled = false;
                    }
                }
            });
        });


        

    }

    

});
