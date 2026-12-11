// Landing /raz-dwa-druk: kalkulator oszczędności + przeniesienie wyniku do formularza.
(function () {
    'use strict';

    const WORKING_DAYS = 21;
    const MINUTES_AFTER = 5;
    const FULL_TIME_HOURS = 160;

    const $ = (id) => document.getElementById(id);
    const quotes = $('rd-quotes');
    const minutes = $('rd-minutes');
    const rate = $('rd-rate');
    if (!quotes || !minutes || !rate) return;

    const fmt = (n) => Math.round(n).toLocaleString('pl-PL');
    const clampNum = (el) => {
        const v = Number(el.value);
        const min = Number(el.min);
        const max = Number(el.max);
        if (!Number.isFinite(v)) return min;
        return Math.min(max, Math.max(min, v));
    };

    let summary = '';

    function update() {
        const q = clampNum(quotes);
        const m = clampNum(minutes);
        const r = clampNum(rate);

        const monthlyQuotes = q * WORKING_DAYS;
        const hoursNow = (monthlyQuotes * m) / 60;
        const hoursAfter = (monthlyQuotes * Math.min(m, MINUTES_AFTER)) / 60;
        const savedHours = Math.max(0, hoursNow - hoursAfter);
        const savedMoney = savedHours * r;

        $('rd-quotes-out').textContent = q;
        $('rd-minutes-out').textContent = m;
        $('rd-rate-out').textContent = r;
        $('rd-hours').textContent = fmt(hoursNow);
        $('rd-saved-h').textContent = fmt(savedHours);
        $('rd-saved-zl').textContent = fmt(savedMoney) + ' zł';

        let note;
        if (hoursNow >= FULL_TIME_HOURS * 2) note = 'To ok. ' + fmt(hoursNow / FULL_TIME_HOURS) + ' pełnych etatów.';
        else if (hoursNow >= FULL_TIME_HOURS) note = 'To więcej niż pełen etat jednej osoby.';
        else if (hoursNow >= FULL_TIME_HOURS / 2) note = 'To ponad pół etatu jednej osoby.';
        else note = 'To ' + fmt((hoursNow / FULL_TIME_HOURS) * 100) + '% etatu jednej osoby.';
        $('rd-hours-note').textContent = note;

        summary = 'Wynik z kalkulatora: ' + q + ' wycen dziennie po ' + m + ' min, ' + r +
            ' zł/h. Dziś ok. ' + fmt(hoursNow) + ' h/mies., do odzyskania ok. ' + fmt(savedHours) +
            ' h (ok. ' + fmt(savedMoney) + ' zł) miesięcznie.';
    }

    [quotes, minutes, rate].forEach((el) => el.addEventListener('input', update));

    const transfer = $('rd-roi-transfer');
    if (transfer) {
        transfer.addEventListener('click', () => {
            const message = $('message');
            const contact = $('kontakt');
            if (message) {
                message.value = message.value.trim()
                    ? message.value.trim() + '\n' + summary
                    : summary;
            }
            if (contact) {
                const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                contact.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
            }
            const firstField = $('name');
            if (firstField) setTimeout(() => firstField.focus({ preventScroll: true }), 400);
        });
    }

    update();
})();
