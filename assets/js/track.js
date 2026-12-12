// Zdarzenia analityczne: kliknięcia elementów z [data-track] i wysłany formularz.
// Wysyła do Cloudflare Zaraz (window.zaraz.track), który Cloudflare wstrzykuje
// na domenie przepuszczonej przez proxy; bez Zaraza nic nie robi. Bez danych osobowych: tylko nazwa zdarzenia,
// ścieżka strony i temat formularza (projectType).
(function () {
    'use strict';

    function track(name, data) {
        try {
            if (window.zaraz && typeof window.zaraz.track === 'function') {
                window.zaraz.track(name, data);
            }
        } catch (e) { /* analityka nie może psuć strony */ }
    }

    window.kwTrack = track;

    document.addEventListener('click', function (e) {
        var el = e.target.closest ? e.target.closest('[data-track]') : null;
        if (el) track(el.dataset.track, { page: location.pathname });
    });

    document.addEventListener('kw:lead', function (e) {
        var type = (e.detail && e.detail.projectType) || 'brak';
        track('form_submit', { page: location.pathname, type: type });
    });
})();
