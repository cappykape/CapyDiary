// ============================================================
// FAQ PAGE
// ============================================================

const btnBack = document.getElementById('btnBack');

if (btnBack) {
    btnBack.addEventListener('click', (e) => {
        e.preventDefault();

    
        setTimeout(() => {
            if (window.history.length > 1) {
                window.history.back();
            } else {
                window.location.href = '../index.html';  
            }
        }, 150);
    });
}