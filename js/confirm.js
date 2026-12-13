
/* ============================================================
   CAPYDIARY — Reusable Confirmation Dialog
   ============================================================ */

function showConfirm(options) {
    const {
        title = 'Are you sure?',
        message = '',
        confirmText = 'Yes',
        cancelText = 'Nope',
        showCancel = true,
        showSlider = false,
        currentSliderValue = 50,
        onConfirm = () => {},
        onCancel = () => {}
    } = options;

    /* ============================================================
       REMEMBER WHAT WAS FOCUSED BEFORE
       ============================================================ */
    const previouslyFocused = document.activeElement;

    /* ============================================================
       BUILD DOM
       ============================================================ */
    const overlay = document.createElement('div');
    overlay.className = 'confirm-overlay';

    // Conditionally build the slider HTML
    const sliderHTML = showSlider ? `
        <div class="confirm-slider-wrapper" style="margin: 15px 0;">
            <input
                type="range"
                id="confirmSlider"
                min="0"
                max="100"
                value="${currentSliderValue}"
                style="width: 100%; accent-color: #6b4c3a;"
            >
            <div
                id="confirmSliderLabel"
                style="font-weight: bold; margin-top: 5px; color: #4a3627;"
            >
                ${currentSliderValue}%
            </div>
        </div>
    ` : '';

    // Conditionally build the Cancel button
    const cancelButtonHTML = showCancel ? `
        <button
            class="confirm-btn confirm-btn-cancel"
            id="confirmCancel"
            type="button"
        >
            ${cancelText}
        </button>
    ` : '';

    overlay.innerHTML = `
        <div
            class="confirm-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmTitle"
            aria-describedby="confirmMessage"
        >
            <img
                src="../Final-Assets/capy-confirm.png"
                alt=""
                class="confirm-capy"
            >

            <h2 class="confirm-title" id="confirmTitle">
                ${title}
            </h2>

            <p class="confirm-message" id="confirmMessage">
                ${message}
            </p>

            ${sliderHTML}

            <div class="confirm-actions">
                ${cancelButtonHTML}

                <button
                    class="confirm-btn confirm-btn-ok"
                    id="confirmOk"
                    type="button"
                >
                    ${confirmText}
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    /* ============================================================
       SLIDER FUNCTIONALITY
       ============================================================ */
    if (showSlider) {
        const sliderInput = overlay.querySelector('#confirmSlider');
        const sliderLabel = overlay.querySelector('#confirmSliderLabel');

        sliderInput.addEventListener('input', (e) => {
            sliderLabel.textContent = e.target.value + '%';
        });
    }

    /* ============================================================
       FADE IN AND FOCUS
       ============================================================ */
    requestAnimationFrame(() => {
        overlay.classList.add('show');
    });

    setTimeout(() => {
        const okBtn = overlay.querySelector('#confirmOk');

        if (okBtn) {
            okBtn.focus();
        }
    }, 50);

    /* ============================================================
       CLOSE HELPER
       ============================================================ */
    let isClosing = false;

    function close(callback) {
        if (isClosing) return;

        isClosing = true;
        overlay.classList.remove('show');

        setTimeout(() => {
            overlay.remove();

            // Restore focus
            if (
                previouslyFocused &&
                typeof previouslyFocused.focus === 'function'
            ) {
                previouslyFocused.focus();
            }

            // Execute callback
            if (typeof callback === 'function') {
                callback();
            }
        }, 250);
    }

    /* ============================================================
       EVENT LISTENERS
       ============================================================ */

    // Confirm button
    overlay.querySelector('#confirmOk').addEventListener('click', () => {
        let finalResult;

        if (showSlider) {
            finalResult = overlay.querySelector('#confirmSlider').value;
        }

        close(() => onConfirm(finalResult));
    });

    // Cancel button (only exists when showCancel is true)
    overlay.querySelector('#confirmCancel')?.addEventListener('click', () => {
        close(onCancel);
    });

    // Click outside the popup
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            close(onCancel);
        }
    });

    // Escape key
    function escHandler(e) {
        if (e.key === 'Escape') {
            close(onCancel);
        }
    }

    document.addEventListener('keydown', escHandler);

    // Remove keyboard listener when popup is removed
    const originalRemove = overlay.remove.bind(overlay);

    overlay.remove = () => {
        document.removeEventListener('keydown', escHandler);
        originalRemove();
    };
}
