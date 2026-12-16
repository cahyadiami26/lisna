/* AMR dan Assessment Lisna — JS dasar */
(function () {
    'use strict';

    // Konfirmasi aksi hapus
    document.addEventListener('submit', function (ev) {
        var form = ev.target;
        if (form && form.dataset && form.dataset.confirm) {
            if (!window.confirm(form.dataset.confirm)) {
                ev.preventDefault();
            }
        }
    });

    // Tutup menu mobile saat klik di luar sidebar
    document.addEventListener('click', function (ev) {
        if (!document.body.classList.contains('nav-open')) return;
        var sidebar = document.querySelector('.sidebar');
        var toggle = document.querySelector('.menu-toggle');
        if (sidebar && !sidebar.contains(ev.target) && toggle && !toggle.contains(ev.target)) {
            document.body.classList.remove('nav-open');
        }
    });

    // Auto-hide alert setelah 6 detik
    document.querySelectorAll('.alert').forEach(function (el) {
        if (el.classList.contains('alert-danger')) return;
        setTimeout(function () {
            el.style.transition = 'opacity .5s ease';
            el.style.opacity = '0';
            setTimeout(function () { el.remove(); }, 600);
        }, 6000);
    });
})();
