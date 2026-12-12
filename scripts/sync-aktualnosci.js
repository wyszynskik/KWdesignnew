#!/usr/bin/env node
// Renders assets/data/aktualnosci.json into index.html and portfolio.html
// between <!-- aktualnosci:NAME --> markers, as static HTML (no JS, no fetch),
// so the entries are visible to search engines.
// The index hero also gets a thin "Właśnie skończyłem: <title>" bar under the
// menu, linking straight to the newest entry's case study (or to the section), rendered here rather than by JS so it causes no layout shift.
// Empty list = no section and no hero link.
//
// Usage:
//   node scripts/sync-aktualnosci.js          writes changes to disk
//   node scripts/sync-aktualnosci.js --check  exits 1 if any file is stale, writes nothing
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');
const DATA_FILE = path.join(ROOT, 'assets/data/aktualnosci.json');
const STALE_DAYS = 90;

const TARGETS = [
  { file: 'index.html', marker: 'index', id: 'aktualnosci', limit: 3, reveal: true, hero: true },
  { file: 'portfolio.html', marker: 'portfolio', id: 'aktualnosci-portfolio', limit: 6, reveal: false },
];

const MONTHS = ['styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec',
  'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień'];

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fail(msg) {
  console.error('aktualnosci.json: ' + msg);
  process.exit(1);
}

function loadEntries() {
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    fail('nie da się wczytać pliku (' + e.message + ')');
  }
  const list = Array.isArray(raw && raw.wpisy) ? raw.wpisy : fail('brak tablicy "wpisy"');

  return list.map((w, i) => {
    const where = 'wpis #' + (i + 1);
    for (const key of ['data', 'kategoria', 'tytul', 'opis']) {
      if (typeof w[key] !== 'string' || !w[key].trim()) fail(where + ': puste pole "' + key + '"');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(w.data) || isNaN(new Date(w.data + 'T12:00:00'))) {
      fail(where + ': "data" musi mieć format RRRR-MM-DD');
    }
    const link = (w.link || '').trim();
    if (link && !/^(\/[^\s]*|https:\/\/[^\s]+)$/.test(link)) {
      fail(where + ': "link" musi zaczynać się od / albo https://');
    }
    const linkedin = (w.linkedin || '').trim();
    if (linkedin && !/^https:\/\/(www\.)?linkedin\.com\/[^\s]+$/.test(linkedin)) {
      fail(where + ': "linkedin" musi być adresem https://www.linkedin.com/...');
    }
    return {
      data: w.data,
      kategoria: w.kategoria.trim(),
      tytul: w.tytul.trim(),
      opis: w.opis.trim(),
      link,
      linkTekst: (w.linkTekst || '').trim() || 'Zobacz więcej',
      linkedin,
      order: i,
    };
  }).sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : a.order - b.order));
}

function renderCard(w, i, reveal) {
  const d = new Date(w.data + 'T12:00:00');
  const month = MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  const links = [];
  if (w.link) {
    const ext = w.link.startsWith('https://');
    links.push(
      `<a href="${esc(w.link)}" class="news-link" data-track="aktualnosci_link"${ext ? ' target="_blank" rel="noopener"' : ''}>` +
      `${esc(w.linkTekst)}<span class="visually-hidden">: ${esc(w.tytul)}${ext ? ' (otwiera się w nowej karcie)' : ''}</span> <span aria-hidden="true">→</span></a>`
    );
  }
  if (w.linkedin) {
    links.push(
      `<a href="${esc(w.linkedin)}" class="news-link news-link--secondary" data-track="aktualnosci_linkedin" target="_blank" rel="noopener">` +
      `Post na LinkedIn<span class="visually-hidden">: ${esc(w.tytul)} (otwiera się w nowej karcie)</span> <span aria-hidden="true">↗</span></a>`
    );
  }
  const cls = reveal ? 'news-card reveal' : 'news-card';
  const style = reveal ? ` style="--reveal-i: ${i}"` : '';
  return [
    `            <article class="${cls}"${style}>`,
    `                <p class="news-meta"><time datetime="${w.data}">${month}</time><span aria-hidden="true"> · </span>${esc(w.kategoria)}</p>`,
    `                <h3 class="news-title">${esc(w.tytul)}</h3>`,
    `                <p class="news-desc">${esc(w.opis)}</p>`,
    links.length ? `                <p class="news-links">${links.join(' ')}</p>` : null,
    `            </article>`,
  ].filter(Boolean).join('\n');
}

function renderSection(entries, t) {
  const shown = entries.slice(0, t.limit);
  if (!shown.length) return '';
  const r = t.reveal ? ' reveal' : '';
  return [
    `<section id="${t.id}" class="news-section" aria-labelledby="${t.id}-title">`,
    `    <div class="container">`,
    `        <h2 id="${t.id}-title" class="news-heading${r}">Aktualności</h2>`,
    `        <p class="news-lead${r}">Co ostatnio skończyłem.</p>`,
    `        <div class="news-grid">`,
    shown.map((w, i) => renderCard(w, i, t.reveal)).join('\n'),
    `        </div>`,
    `    </div>`,
    `</section>`,
  ].join('\n');
}

function renderHero(entries) {
  if (!entries.length) return '';
  const w = entries[0];
  // Prosto do case study (decyzja Karola); sekcja Aktualności tylko gdy wpis nie ma linku.
  const href = w.link || '#aktualnosci';
  const ext = href.startsWith('https://') ? ' target="_blank" rel="noopener"' : '';
  return [
    `    <div class="news-bar">`,
    `        <a href="${esc(href)}" class="news-bar-link" data-track="hero_fresh_aktualnosci"${ext}>` +
      `<span class="hero-fresh-dot" aria-hidden="true"></span>` +
      `<span class="news-bar-label">Właśnie skończyłem:</span> ` +
      `<span class="news-bar-title">${esc(w.tytul)}</span>` +
      `<span class="news-bar-more">Zobacz</span>` +
      `<span class="news-bar-arrow" aria-hidden="true">→</span></a>`,
    `    </div>`,
  ].join('\n');
}

function replaceBetween(content, name, replacement) {
  const open = `<!-- aktualnosci:${name} -->`;
  const close = `<!-- /aktualnosci:${name} -->`;
  const start = content.indexOf(open);
  const end = content.indexOf(close);
  if (start === -1 || end === -1 || end < start) return null;
  const indent = content.slice(content.lastIndexOf('\n', start) + 1, start);
  const inner = replacement ? `\n${replacement}\n${indent}` : `\n${indent}`;
  return content.slice(0, start + open.length) + inner + content.slice(end);
}

const entries = loadEntries();
const stale = [];
const changed = [];

for (const t of TARGETS) {
  const fp = path.join(ROOT, t.file);
  const original = fs.readFileSync(fp, 'utf8');
  let next = replaceBetween(original, t.marker, renderSection(entries, t));
  if (next === null) fail('brak znaczników <!-- aktualnosci:' + t.marker + ' --> w ' + t.file);
  if (t.hero) {
    next = replaceBetween(next, 'hero', renderHero(entries));
    if (next === null) fail('brak znaczników <!-- aktualnosci:hero --> w ' + t.file);
  }
  if (next !== original) {
    stale.push(t.file);
    if (!CHECK) {
      fs.writeFileSync(fp, next, 'utf8');
      changed.push(t.file);
    }
  }
}

if (entries.length) {
  const ageDays = (Date.now() - new Date(entries[0].data + 'T12:00:00')) / 864e5;
  if (ageDays > STALE_DAYS) {
    console.warn(`Uwaga: najnowszy wpis Aktualności ma ${Math.floor(ageDays)} dni. Dodaj nowy, żeby strona nie wyglądała na porzuconą.`);
  }
}

if (CHECK) {
  if (stale.length) {
    console.error('Aktualności niezsynchronizowane: ' + stale.join(', ') + ' (uruchom npm run sync)');
    process.exit(1);
  }
  console.log('aktualnosci:check OK');
} else {
  console.log('Aktualności: zaktualizowano ' + changed.length + ' plik(ów)' + (changed.length ? ': ' + changed.join(', ') : ''));
}
