const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SOURCE = path.join(ROOT, 'narzedzie.html');
const TEMPLATE = path.join(__dirname, 'pdf', 'checklista.html');
const OUT = path.join(ROOT, 'assets', 'pdf', '7-sygnalow-automatyzacja.pdf');
const TMP = path.join(__dirname, 'pdf', '.render.html');

function extractSignals(html) {
  const re = /class="lm-point-num">(\d+)<\/[a-z]+>[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g;
  const out = [];
  let m;
  while ((m = re.exec(html))) out.push({ num: m[1], title: m[2].trim(), desc: m[3].trim() });
  return out;
}

(async () => {
  const signals = extractSignals(fs.readFileSync(SOURCE, 'utf8'));
  if (signals.length !== 7) throw new Error(`Oczekiwano 7 sygnałów w narzedzie.html, znaleziono ${signals.length}`);
  const items = signals.map((s) =>
    `    <li class="signal"><span class="box"></span><div><span class="num">${s.num}</span><h3>${s.title}</h3><p>${s.desc}</p></div></li>`
  ).join('\n');
  fs.writeFileSync(TMP, fs.readFileSync(TEMPLATE, 'utf8').replace('<!-- SIGNALS -->', items));
  const opts = process.env.PW_EXECUTABLE ? { executablePath: process.env.PW_EXECUTABLE } : {};
  const browser = await chromium.launch(opts);
  try {
    const page = await browser.newPage();
    await page.goto('file://' + TMP, { waitUntil: 'load' });
    await page.evaluate('document.fonts.ready');
    await page.pdf({ path: OUT, format: 'A4', printBackground: true, preferCSSPageSize: true });
  } finally {
    await browser.close();
    fs.rmSync(TMP, { force: true });
  }
  console.log('PDF:', path.relative(ROOT, OUT), fs.statSync(OUT).size, 'B');
})().catch((err) => { console.error(err.message); process.exit(1); });
