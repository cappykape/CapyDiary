/* ============================================================
   CAPYDIARY — AUDIO MANAGER
   SFX + Background Music
   ============================================================ */
const AudioManager = (function () {

    const inHtmlFolder = window.location.pathname.includes('/html/');
    const BASE = inHtmlFolder
        ? '../Final-Assets/audio/'
        : 'Final-Assets/audio/';

    /* ---------- PAGE / AUTH CHECKS ---------- */
    function isPublicPage() {
        return document.documentElement.dataset.public === 'true';
    }

    function isLoggedIn() {
        return !!localStorage.getItem('capyDiaryUser');
    }

    /* ---------- SFX REGISTRY ---------- */
    const SOUNDS = {
        click:   BASE + 'click.mp3',
        send:    BASE + 'send.mp3',
        receive: BASE + 'receive.mp3',
        error:   BASE + 'error.mp3'
    };

    const pool = {};
    function preload(name) {
        if (!SOUNDS[name]) return;
        const audio = new Audio(SOUNDS[name]);
        audio.preload = 'auto';
        pool[name] = audio;
    }
    Object.keys(SOUNDS).forEach(preload);

    /* ---------- ENABLED CHECKS ---------- */
    function isEnabled() {
        if (isPublicPage() || !isLoggedIn()) return false;
        return localStorage.getItem('capySoundEffects') !== 'false';
    }

    function isMusicEnabled() {
        if (isPublicPage() || !isLoggedIn()) return false;
        return localStorage.getItem('capyBackgroundMusic') === 'true';
    }

    /* ---------- SFX PLAYBACK ---------- */
    function play(name, volume) {
        if (!isEnabled()) return;
        const base = pool[name];
        if (!base) return;

        const audio = base.cloneNode();
        audio.volume = typeof volume === 'number' ? volume : 0.6;

        const p = audio.play();
        if (p && p.catch) p.catch(() => {});

        audio.addEventListener('ended', () => { audio.remove(); }, { once: true });
    }

    function click()   { play('click',   0.35); }
    function send()    { play('send',    0.55); }
    function receive() { play('receive', 0.55); }
    function error()   { play('error',   0.55); }

    /* ---------- BACKGROUND MUSIC ---------- */
    const MUSIC_PATH = BASE + 'background-music.mp3';
    const MUSIC_VOLUME = 0.25;   // quiet — sits under SFX
    let musicAudio = null;

    function startMusic() {
        if (!isMusicEnabled()) return;

        if (musicAudio) {
            const p = musicAudio.play();
            if (p && p.catch) p.catch(() => {});
            return;
        }

        musicAudio = new Audio(MUSIC_PATH);
        musicAudio.loop = true;
        musicAudio.volume = MUSIC_VOLUME;

        const savedTime = parseFloat(sessionStorage.getItem('capyMusicTime') || '0');
        if (savedTime > 0 && savedTime < 3600) {
            try { musicAudio.currentTime = savedTime; } catch {}
        }

        const p = musicAudio.play();
        if (p && p.catch) p.catch(() => {});
    }

    function stopMusic() {
        if (musicAudio) {
            try {
                musicAudio.pause();
                musicAudio.currentTime = 0;
            } catch {}
            musicAudio = null;
        }
        sessionStorage.removeItem('capyMusicTime');
    }

    function syncMusic() {
        if (isMusicEnabled()) {
            startMusic();
        } else {
            stopMusic();
        }
    }


    window.addEventListener('beforeunload', () => {
        if (musicAudio && !musicAudio.paused) {
            sessionStorage.setItem('capyMusicTime', String(musicAudio.currentTime));
        }
    });


    function unlockMusic() {
        if (isPublicPage()) {
            document.removeEventListener('click', unlockMusic);
            document.removeEventListener('keydown', unlockMusic);
            document.removeEventListener('touchstart', unlockMusic);
            return;
        }
        syncMusic();
        document.removeEventListener('click', unlockMusic);
        document.removeEventListener('keydown', unlockMusic);
        document.removeEventListener('touchstart', unlockMusic);
    }
    document.addEventListener('click', unlockMusic);
    document.addEventListener('keydown', unlockMusic);
    document.addEventListener('touchstart', unlockMusic);

    try { syncMusic(); } catch (err) {
        console.error('[AudioManager] init failed:', err);
    }

    window.addEventListener('pageshow', () => {
        try { syncMusic(); } catch (err) {
            console.error('[AudioManager] pageshow sync failed:', err);
        }
    });

    /* ---------- GLOBAL CLICK LISTENER (SFX) ---------- */
    document.addEventListener('click', (e) => {
        const target = e.target.closest(
            'button, a, summary, [role="button"], [role="tab"], [role="switch"], .feature-icon'
        );
        if (target && !target.hasAttribute('data-no-sound')) {
            click();
        }
    }, true);

    return {
        click,
        send,
        receive,
        error,
        syncMusic,
        startMusic,
        stopMusic,
        isEnabled,
        isMusicEnabled
    };
})();