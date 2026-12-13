/* ============================================================
   CAPY'S DIARY — Frontend prototype
   - Placeholder diary entries for September 1–28
   - Each entry is written in the POV of a specific capybara
   - Mood orb updates per date
   - Calendar filter jumps to a specific date
   - Mood orb hover explains the day's vibe
   - Calendar displays mood indicators for dates with entries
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
       MOOD ORB INFORMATION
       ============================================================ */

    const MOOD_ORBS = {

        yellow: {
            file: 'orb-yellow.png',
            label: 'Pure Sunshine',
            description:
                'High energy, major wins, excited venting, good news, or lots of laughing in chat.'
        },

        blue: {
            file: 'orb-blue.png',
            label: 'Soft & Cozy',
            description:
                'Casual low-stakes chats, relaxed updates, peaceful routines, or wholesome check-ins.'
        },

        indigo: {
            file: 'orb-indigo.png',
            label: 'Rainy Day Melancholy',
            description:
                'Crying, sadness, heartbreak, feeling overwhelmed, exhaustion, or bad news.'
        },

        red: {
            file: 'orb-red.png',
            label: 'Spicy & Fuming',
            description:
                'Venting about annoying bosses, bad drivers, frustrating situations, or pure rage.'
        },

        violet: {
            file: 'orb-violet.png',
            label: 'Unhinged Chaos',
            description:
                'Wild mood swings, crazy plot twists, absurd stories, rapid topic changes, or pure brainrot.'
        },

        black: {
            file: 'orb-black.png',
            label: 'Impending Doom',
            description:
                'Overthinking, panic about deadlines or exams, existential dread, or heavy anxiety.'
        },

        gray: {
            file: 'orb-gray.png',
            label: 'Zombie Mode',
            description:
                'Burnt out, brain fried, running on zero sleep, or barely typing coherent sentences.'
        },

        green: {
            file: 'orb-green.png',
            label: 'Bittersweet Stew',
            description:
                'A mix of good and bad moments, balanced updates, or a typical average day.'
        }

    };


    /* ============================================================
       DOM REFERENCES
       ============================================================ */

    const diaryContent =
        document.getElementById('diaryContent');

    const moodOrb =
        document.getElementById('currentMoodOrb');

    const moodLabel =
        document.getElementById('moodLabel');

    const moodTooltip =
        document.getElementById('moodTooltip');

    const moodOrbWrapper =
        document.querySelector('.mood-orb-wrapper');

    const btnLeft =
        document.getElementById('btnLeft');

    const calendarClip =
        document.getElementById('calendarClip');

    const hiddenPicker =
        document.getElementById('hiddenDatePicker');
        let currentDisplayDate = null;
        let calendarInstance = null;


    /* ============================================================
       DATE FORMATTER
       ============================================================ */

    function formatDate(dateStr) {

        const date =
            new Date(
                dateStr + 'T00:00:00'
            );

        return date.toLocaleDateString(
            'en-US',
            {
                month: 'long',
                day: 'numeric',
                year: 'numeric'
            }
        );
    }


    /* ============================================================
       RENDER DIARY ENTRIES
       ============================================================ */

    function renderEntries(entries) {
        if (!diaryContent) return;
        diaryContent.scrollTop = 0;

        if (!entries.length) {
            diaryContent.innerHTML = `
                <div class="diary-empty">
                    No entries for this day. Capy took a nap. 💤
                </div>
            `;
            announceToScreenReader('No diary entries for this date.');
            return;
        }
        // Track the currently-displayed date for re-render after delete
        currentDisplayDate = entries[0].date;

        diaryContent.innerHTML = entries.map(entry => {
        const baseName = entry.capy.startsWith('Capy')
            ? entry.capy
            : `Capy${entry.capy}`;

        const nickname = entry.capyNickname || null;
        const displayName = nickname ? `${nickname} ${baseName}` : baseName;

            return `
                <div class="diary-entry">
                    <button type="button"
                            class="entry-delete-btn"
                            data-entry-id="${entry.id}"
                            aria-label="Delete this diary entry">
                        <img src="../Final-Assets/btn-delete.png" alt="">
                    </button>
                    <div class="diary-date">${formatDate(entry.date)}</div><br>
                    <div class="diary-text">${entry.text.replace(/\n/g, '<br>')}</div>
                    <div class="diary-capy">— ${displayName}</div>
                </div>
            `;
        }).join('');

        const count = entries.length;
        announceToScreenReader(
            count === 1
                ? `Diary entry for ${formatDate(entries[0].date)} loaded.`
                : `${count} diary entries loaded.`
        );
    }

    /* ============================================================
       UPDATE MOOD ORB
       ============================================================ */

    function updateMoodOrb(moodKey) {
        if (!moodOrb) return;
        const mood = MOOD_ORBS[moodKey] || MOOD_ORBS.blue;

        // Get the img inside the button
        const img = moodOrb.querySelector('img') || moodOrb;
        img.src = `../Final-Assets/orbs/${mood.file}`;

        // Update button aria-label
        moodOrb.setAttribute('aria-label', `Today's mood: ${mood.label}`);

        // Update visible label
        if (moodLabel) {
            moodLabel.textContent = mood.label;
        }
    }

    /* ============================================================
       HIDE MOOD ORB
       ============================================================ */

    function hideMoodOrb() {

        if (moodOrbWrapper) {

            moodOrbWrapper.style.display =
                'none';
        }
    }


    //Load diary entries from the backend API and display the latest entry
    let ENTRIES = [];
    let LATEST_ENTRY = null;

    async function loadDiaryEntries() {
        const username = localStorage.getItem('capyDiaryUser');

        if (!username) {
            window.location.replace('../index.html');
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:3000/api/diary?username=${encodeURIComponent(username)}`
            );

            if (!response.ok) {
                throw new Error('Failed to load diary entries.');
            }

            const data = await response.json();
            ENTRIES = data.entries || [];

            if (ENTRIES.length === 0) {
                renderEntries([]);
                hideMoodOrb();
                return;
            }

            //Show the latest entry first
            LATEST_ENTRY = ENTRIES[0];

            const latestDate = LATEST_ENTRY.date;

            const latestDayEntries = ENTRIES.filter(
                entry => entry.date === latestDate
            );

            renderEntries(latestDayEntries);
            updateMoodOrb(LATEST_ENTRY.mood);

            } catch (error) {
                console.error('Error loading diary entries:', error);
                renderEntries([]);
                hideMoodOrb();
            }
        }

        loadDiaryEntries();

    /* ============================================================
       LEFT ARROW
       ============================================================ */

    if (btnLeft) {

        btnLeft.addEventListener(
            'click',
            () => {

                setTimeout(
                    () => {

                        window.location.href =
                            'home.html';

                    },
                    150
                );
            }
        );
    }


    /* ============================================================
       CALENDAR FILTER + MOOD TRACKER
       ============================================================ */
if (
    calendarClip &&
    hiddenPicker &&
    typeof flatpickr !== 'undefined'
) {
    let currentDate = LATEST_ENTRY?.date || new Date().toISOString().slice(0, 10);

    function applyDateFilter(dateStr) {
        if (!dateStr) return;

        const filtered = ENTRIES.filter(
            entry => entry.date === dateStr
        );

        if (filtered.length > 0) {
            renderEntries(filtered);
            updateMoodOrb(filtered[0].mood);

            if (moodOrbWrapper) {
                moodOrbWrapper.style.display = '';
            }
        } else {
            renderEntries([]);
            hideMoodOrb();
        }

        currentDate = dateStr;
    }

    const calendar = flatpickr(hiddenPicker, {
        disableMobile: true,
        clickOpens: false,
        defaultDate: currentDate,
        dateFormat: 'Y-m-d',

        onChange: (selectedDates, dateStr) => {
            applyDateFilter(dateStr);
        },

        onDayCreate: (dObj, dStr, fp, dayElem) => {
            const date = dayElem.dateObj;

            const year = date.getFullYear();
            const month = String(
                date.getMonth() + 1
            ).padStart(2, '0');
            const day = String(
                date.getDate()
            ).padStart(2, '0');

            const calendarDate =
                `${year}-${month}-${day}`;

            const entry = ENTRIES.find(
                item => item.date === calendarDate
            );

            if (!entry) return;

            const mood = MOOD_ORBS[entry.mood];
            if (!mood) return;

            const indicator = document.createElement('span');

            indicator.classList.add(
                'calendar-mood-dot',
                `mood-${entry.mood}`
            );

            dayElem.appendChild(indicator);

            dayElem.dataset.moodTooltip =
                `${mood.label}: ${mood.description}`;

            dayElem.setAttribute(
                'aria-label',
                `${formatDate(calendarDate)} — ${mood.label}. ${mood.description}`
            );
        }
    });

    calendarInstance = calendar;

    hiddenPicker.addEventListener('change', () => {
        applyDateFilter(hiddenPicker.value);
    });

    calendarClip.addEventListener('click', () => {
        calendar.open();
        setTimeout(() => hiddenPicker.focus(), 50);
    });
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

            /* ============================================================
                DELETE DIARY ENTRY — per log
                ============================================================ */
                if (diaryContent) {
                    diaryContent.addEventListener('click', (e) => {
                        const deleteBtn = e.target.closest('.entry-delete-btn');
                        if (!deleteBtn) return;

                        const entryId = deleteBtn.dataset.entryId;
                        if (!entryId) return;

                        showConfirm({
                            title: 'Delete this entry?',
                            message: 'This diary entry will be gone forever. Are you sure?',
                            confirmText: 'Delete',
                            cancelText: 'Keep it',
                            onConfirm: () => deleteDiaryEntry(entryId)
                        });
                    });
                }

                async function deleteDiaryEntry(entryId) {
                    const username = localStorage.getItem('capyDiaryUser');
                    if (!username) return;

                    try {
                        const response = await fetch(
                            `http://localhost:3000/api/diary/${encodeURIComponent(entryId)}`,
                            {
                                method: 'DELETE',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ username })
                            }
                        );

                        if (!response.ok) {
                            const data = await response.json();
                            throw new Error(data.message || 'Failed to delete entry.');
                        }

                        // Remove from local array
                        const deletedEntry = ENTRIES.find(e => e.id === entryId);
                        ENTRIES = ENTRIES.filter(entry => entry.id !== entryId);

                        announceToScreenReader('Diary entry deleted.');

                        // Re-render the same date's entries
                        const dateToShow = deletedEntry?.date || currentDisplayDate;
                        const remainingForDate = ENTRIES.filter(e => e.date === dateToShow);

                        if (remainingForDate.length > 0) {
                            // Still have entries for this date — show them
                            renderEntries(remainingForDate);
                            updateMoodOrb(remainingForDate[0].mood);
                        } else if (ENTRIES.length > 0) {
                            // No more entries for this date — jump to latest date with entries
                            const latestDate = ENTRIES[0].date;
                            const latestEntries = ENTRIES.filter(e => e.date === latestDate);
                            renderEntries(latestEntries);
                            updateMoodOrb(latestEntries[0].mood);
                        } else {
                            // No entries at all
                            renderEntries([]);
                            hideMoodOrb();
                        }

                        // ⬇️ Refresh calendar to reflect deletion
                        if (calendarInstance) {
                            if (remainingForDate.length === 0 && ENTRIES.length > 0) {
                                const latestDate = ENTRIES[0].date;
                                if (latestDate !== currentDisplayDate) {
                                    calendarInstance.setDate(latestDate, false);
                                }
                            }
                            calendarInstance.redraw();
                        }

                    } catch (err) {
                        console.error('Delete error:', err);
                        alert('Could not delete the entry. Please try again.');
                    }
                }

});
