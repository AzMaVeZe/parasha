#!/usr/bin/env node
/* מייצר את העמודים הסטטיים של הארכיון מתוך js/data.js:
 *
 *   p/<שם>/index.html   עמוד אמיתי לכל דף - 62 עמודים
 *   p/index.html        מפת הארכיון: קישורים אמיתיים לכל הדפים
 *   sitemap.xml         כל העמודים שמותר לאנדקס
 *   llms.txt            תיאור האתר למערכות AI
 *
 * למה: האתר עצמו מנותב ב-hash (‎#p=<שם>‎). מנועי חיפוש אינם רואים מקטע כתובת
 * (fragment) כעמוד נפרד, ולכן 62 הדפים היו עמוד יחיד מבחינתם. העמודים כאן הם
 * כתובות אמיתיות שאפשר לאנדקס, לשתף ולצטט. כתובות ה-hash הישנות ממשיכות לעבוד
 * כשהיו - הן לא נגעו.
 *
 * להריץ:  node scripts/build-pages.js [תיקיית פלט]     (ברירת מחדל: dist)
 * רץ אוטומטית מתוך scripts/build-site.sh.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(root, 'dist'));

const SITE = 'https://parasha.azma.app';
const AUTHOR = 'אריאל ז\'יטניצקי';
const BRAND = 'בין הנכתב לנגלה';
const BRAND_FULL = 'בין הנכתב לנגלה - על פרשת השבוע';
const TAGLINE = 'דפים לפרשות השבוע - לצפייה וקריאה, להורדה ולהדפסה לשולחן שבת, וגם להאזנה';

/* אותו CSP שיושב ב-index.html וב-_headers. שלושתם חייבים להישאר תואמים. */
const CSP = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com/beacon.min.js; style-src 'self' 'unsafe-inline'; " +
  "font-src 'self'; img-src 'self' data:; media-src 'self'; " +
  "connect-src 'self' https://www.hebcal.com https://parasha-newsletter.azma.workers.dev https://cloudflareinsights.com; " +
  "frame-src 'self' https://open.spotify.com; object-src 'none'; base-uri 'self'; form-action 'self'";

/* ---------- טעינת הנתונים ---------- */
global.window = {};
require(path.join(root, 'js/data.js'));
require(path.join(root, 'js/pdf-manifest.js'));
require(path.join(root, 'js/riddles.js'));

const DATA = global.window.PARASHA_DATA;
const PDF_SET = new Set(global.window.PDF_FILES || []);
const RIDDLES = global.window.PARASHA_RIDDLES || {};
const SHOW_URL = global.window.SPOTIFY_SHOW_URL;
const FEED_URL = (global.window.PODCAST_FEED_URL || '').trim();

/* ---------- עזרים ---------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// שם עברי -> מקטע כתובת. גרשיים יורדים ורווח הופך למקף, כמו בשמות קבצי ה-PDF:
// ט"ו באב -> טו-באב
const slug = name => name.replace(/["'׳״]/g, '').replace(/\s+/g, '-');

// js/site.js מרכיב את אותה כתובת בדפדפן. אם השניים ייפרדו, כל הקישורים
// בארכיון יובילו ל-404 - ולכן זו שגיאת בנייה ולא הערה בקוד.
const SLUG_SRC = "name.replace(/[\"'׳״]/g, '').replace(/\\s+/g, '-')";
if (!fs.readFileSync(path.join(root, 'js/site.js'), 'utf8').includes(SLUG_SRC)) {
  console.error('שגיאה: pageSlug ב-js/site.js אינו זהה ל-slug() כאן. הקישורים באתר יישברו.');
  process.exit(1);
}

// ה-JSON-LD של index.html נכתב ביד, ולכן ‎webFeed‎ עלול להיפרד מ-data.js.
// זו הייתה התקלה: השדה הצביע לעמוד התוכנית בספוטיפיי במקום לפיד. שגיאת בנייה
// ולא הערה בקוד, כדי שהדבר לא יישכח ברגע שהפיד יידלק.
{
  const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const inHome = /"webFeed"\s*:\s*"([^"]*)"/.exec(home);
  if ((inHome ? inHome[1] : '') !== FEED_URL) {
    console.error('שגיאה: ‎webFeed‎ ב-index.html אינו זהה ל-PODCAST_FEED_URL ב-js/data.js.\n' +
      `  ב-index.html: ${inHome ? inHome[1] : '(אין שדה)'}\n` +
      `  ב-data.js:    ${FEED_URL || '(ריק)'}`);
    process.exit(1);
  }
}

// עברית בכתובת עובדת, אבל רק כשהיא מקודדת ב-percent. הכתובת המלאה נכנסת
// ל-canonical, ל-og:url ולמפת האתר; הקישורים בתוך העמודים יחסיים לשורש.
const pagePath = name => '/p/' + encodeURIComponent(slug(name)) + '/';
const pageUrl = name => SITE + pagePath(name);
const abs = p => SITE + '/' + encodeURI(p.replace(/^\//, ''));

const pdfExists = p => p && PDF_SET.has(p.replace('assets/pdfs/', ''));

/* הטקסט שחולץ מהדף (scripts/extract-sheet-text.py). מוטמע בעמוד בתוך
 * <details> סגור: המראה נשאר כמו קודם, אבל הטקסט קיים ב-HTML ולכן מנועי
 * חיפוש קוראים אותו. פסקה שרוב תוכנה מנוקד היא ציטוט, ומוצגת בגופן הפסוקים. */
const NIKUD = /[֑-ׇ]/g;
function sheetText(pdf) {
  if (!pdf) return null;
  const p = path.join(root, pdf.replace('assets/pdfs/', 'assets/sheet-text/').replace(/\.pdf$/i, '.json'));
  if (!fs.existsSync(p)) return null;
  const t = JSON.parse(fs.readFileSync(p, 'utf8'));
  return t.paragraphs && t.paragraphs.length ? t : null;
}
const isQuote = s => (s.match(NIKUD) || []).length > s.length * 0.08;

/* המקורות שהדף מצטט, עם הנוסח מספריא (scripts/sefaria-sources.py). נבדקו ביד
 * לפני שהגיעו לכאן. מוצגים ב-<details> סגור נוסף, ומראי המקום שבטקסט הופכים
 * לקישורים לספריא. */
function sheetSources(pdf) {
  if (!pdf) return null;
  const p = path.join(root, pdf.replace('assets/pdfs/', 'assets/sources/').replace(/\.pdf$/i, '.json'));
  if (!fs.existsSync(p)) return null;
  const t = JSON.parse(fs.readFileSync(p, 'utf8'));
  return t.sources && t.sources.length ? t.sources : null;
}
// פסקה (או הערת שוליים) מהדף, מוגנת, ובה מראי המקום שלה כקישורים לספריא.
// here(s): האם המקור s שייך לקטע הזה - לפי s.para בפסקאות, לפי s.fn בהערות.
function linkAnchors(par, here, sources) {
  let h = esc(par);
  for (const s of sources || []) {
    if (!here(s) || !s.anchor) continue;
    const a = esc(s.anchor);
    const at = h.indexOf(a);
    if (at < 0) continue;
    h = h.slice(0, at) + `<a class="source-link" href="${esc(s.url)}" target="_blank" rel="noopener">${a}</a>` + h.slice(at + a.length);
  }
  return h;
}
const LICENSE_HE = { 'Public Domain': 'נחלת הכלל' };

/* דיווח לספריא על המקורות שבדף (Sefaria Linker v3, בלי קישורים).
 * ה-Linker שולח לספריא את התוכן הראשי של העמוד שבו הוא רץ, ואת מראי המקום שהוא
 * מוצא בו רושמת ספריא כ"דפי אינטרנט שמצטטים את המקור". בעמוד הדף עצמו הוא היה
 * סורק גם את "קריאת הדף כטקסט" ומדווח על זיהויים שגויים ("פרק ד'" ← במדבר ד).
 * לכן הוא רץ בעמוד נפרד, p/<שם>/sources.html, שכל תוכנו הוא רשימת המקורות שנבדקו
 * (בשמות האנגליים, שספריא מזהה במדויק), והכתובת הקנונית שלו היא עמוד הדף -
 * וכך הדיווח הוא על עמוד הדף. עמוד הדף טוען אותו ב-iframe נסתר אחרי הטעינה
 * (js/sefaria-report.js). ל-sources.html יש CSP משלו, שמתיר את www.sefaria.org;
 * ה-CSP של כל שאר האתר לא השתנה. ראו _headers. */
const SOURCES_CSP = "default-src 'none'; script-src 'self' https://www.sefaria.org; connect-src https://www.sefaria.org; " +
  "style-src 'self' 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'";
function sourcesReportPage(e, sources) {
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${esc(SOURCES_CSP)}">
<meta name="robots" content="noindex, nofollow">
<title>${esc(metaTitle(e))}</title>
<meta name="description" content="${esc(metaDescription(e))}">
<link rel="canonical" href="${esc(e.url)}">
</head>
<body>
<article>
<h1>${esc(e.title)} - המקורות שבדף</h1>
<p>המקורות שהדף "${esc(e.title)}" מתוך "${esc(BRAND)}" מאת ${esc(AUTHOR)} מצטט, לפי סדר הופעתם בדף:</p>
<ul>
${sources.map(s => `<li>${esc(s.ref)}</li>`).join('\n')}
</ul>
</article>
<script src="/js/sefaria-linker.js"></script>
</body>
</html>
`;
}
// מקור ארוך (סוגיה שלמה, פרק בפירוש) נקטע בגבול מילה, ושאר הנוסח בקישור לספריא.
// אותו גבול ב-js/site.js.
const CLIP = 1800;
const clip = t => (t.length <= CLIP ? t : t.slice(0, t.lastIndexOf(' ', CLIP)) + '…');
// תמונת השיתוף של העמוד (scripts/make-share.mjs). מה שווטסאפ מציג כששולחים
// את הקישור; בלעדיה - תמונת האתר הכללית.
const sharePath = name => 'assets/share/' + slug(name) + '.jpg';
// בכתובת התמונה רק אותיות לטיניות (assets/share/<en>.jpg): הקובץ מועתק לפלט
// בשם הלטיני, כמו כתובת השיתוף עצמה (ראו latinPath).
const shareImagePath = e => 'assets/share/' + e.en + '.jpg';
// ?v= לפי תוכן הקובץ: ווטסאפ שומר תמונה לפי הכתובת, כך שתמונה שהוחלפה
// (למשל כשנוסף לפרשה כרטיס פודקאסט) נטענת מחדש.
const shareImage = e => {
  const rel = sharePath(e.name);
  if (!fileHere(rel)) return null;
  const v = require('crypto').createHash('sha1').update(fs.readFileSync(path.join(root, rel))).digest('hex').slice(0, 8);
  const latin = shareImagePath(e);
  fs.mkdirSync(path.join(out, 'assets/share'), { recursive: true });
  fs.copyFileSync(path.join(root, rel), path.join(out, latin));
  return abs(latin) + '?v=' + v;
};
const previewPath = p => p.replace('assets/pdfs/', 'assets/previews/').replace(/\.pdf$/i, '.jpg');
const fileHere = rel => fs.existsSync(path.join(root, rel));
const episodeId = url => { const m = /open\.spotify\.com\/episode\/([A-Za-z0-9]+)/.exec(url || ''); return m ? m[1] : null; };
/* פרק מתוזמן (spotifyFrom ב-js/data.js) עוד לא מתנגן בספוטיפיי. בזמן הבנייה הוא
 * לא נכנס לנתונים המובנים ול-llms.txt, ובעמוד הוא נכתב מוסתר עם data-podcast-from;
 * js/podcast-gate.js חושף אותו בדפדפן מרגע השחרור, בלי צורך בבנייה מחדש. */
const released = p => !p.spotifyFrom || isNaN(Date.parse(p.spotifyFrom)) || Date.now() >= Date.parse(p.spotifyFrom);

/* שיתוף בווטסאפ: תמיד הכתובת הסטטית /p/<שם>/ ולא #p=. ווטסאפ קורא את
 * og:image מהעמוד שבקישור, ומה שאחרי # לא מגיע לשרת - כך כל פרשה מגיעה
 * עם תמונת השיתוף שלה. js/site.js בונה את אותו קישור בתוך האתר. */
const waText = (title, url) => title + ' - ' + BRAND + '\n' + url;
const waHref = e => 'https://wa.me/?text=' + encodeURIComponent(waText(e.title, e.shareUrl));

/* כתובת השיתוף: /p/<en>/, עותק של העמוד בכתובת באותיות לטיניות בלבד.
 * בקישור עם עברית בכתובת (‎/p/%D7%95…‎) ווטסאפ לא הציג תצוגה מקדימה, אף שכל
 * תגיות ה-og היו במקומן. ה-canonical של העותק מצביע על העמוד העברי, כך
 * שלמנועי חיפוש זה עמוד אחד. js/site.js בונה את אותו קישור מ-p.en. */
const latinPath = e => '/p/' + e.en + '/';

const isChag = sefer => sefer.id === 'chagim';
const rowTitle = (sefer, p) => (isChag(sefer) ? p.name : 'פרשת ' + p.name);

/* ---------- רשימה שטוחה של כל הדפים ---------- */
const entries = [];
const seen = new Set();
for (const sefer of DATA) {
  for (const p of sefer.parshiot) {
    if (seen.has(p.name)) continue;          // אין כפילויות היום, אבל שלא תיווצר כתובת כפולה
    seen.add(p.name);
    const hasPdf = pdfExists(p.pdf);
    const preview = hasPdf && fileHere(previewPath(p.pdf)) ? previewPath(p.pdf) : null;
    entries.push({
      p, sefer, name: p.name, note: p.note || '',
      title: rowTitle(sefer, p),
      en: p.en,
      shareUrl: SITE + '/p/' + p.en + '/',
      url: pageUrl(p.name),
      href: pagePath(p.name),
      pdf: hasPdf ? p.pdf : null,
      preview,
      episode: released(p) ? episodeId(p.spotify) : null,
      pendingEpisode: released(p) ? null : episodeId(p.spotify),
      episodeFrom: released(p) ? null : p.spotifyFrom,
      riddle: RIDDLES[p.name] || null,
      // עמוד בלי דף אינו ראוי לאינדוקס - אין בו תוכן. הוא עדיין נוצר, כדי
      // שהניווט והקישורים לא ישברו, אבל מסומן noindex ואינו במפת האתר.
      indexable: hasPdf,
    });
  }
}
entries.forEach((e, i) => { e.prev = entries[i - 1] || null; e.next = entries[i + 1] || null; });
{ // שם לטיני לכל דף, ייחודי, ובלי תווים שדורשים קידוד בכתובת
  const seenEn = new Set();
  for (const e of entries) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.en || '') || seenEn.has(e.en)) {
      console.error('שגיאה: ל-' + e.name + ' אין en תקין וייחודי ב-js/data.js (' + e.en + ')');
      process.exit(1);
    }
    seenEn.add(e.en);
  }
}

/* ---------- טקסטים ---------- */
function metaTitle(e) {
  const kind = isChag(e.sefer) ? 'דף לימוד' : 'דף לשולחן שבת';
  return e.title + ' - ' + kind + ' · ' + BRAND;
}
function metaDescription(e) {
  if (!e.pdf) return e.title + ' - ' + BRAND + ', דפי פרשת השבוע מאת ' + AUTHOR + '. הדף לפרשה זו יעלה בקרוב; הארכיון המלא באתר.';
  let d = 'דף ' + (isChag(e.sefer) ? '' : 'פרשת ') + e.name + ' מתוך "' + BRAND + '" מאת ' + AUTHOR +
    ' - לצפייה, להורדה ולהדפסה לשולחן שבת';
  d += e.episode ? ', ולהאזנה לפרק הפודקאסט.' : '.';
  return d;
}
function introText(e) {
  const parts = [];
  if (e.pdf) {
    parts.push('"' + e.title + '" - דף מתוך "' + BRAND_FULL + '", סדרת דפי פרשת השבוע של ' + AUTHOR + ': ' +
      'קריאה מחודשת בפסוקים, שאלות, מדרשים והרבה סימני שאלה. הדף מיועד לצפייה, להורדה ולהדפסה לשולחן שבת.');
    if (e.note) parts.push('הדף מוגש ' + e.note + '.');
    if (e.episode) parts.push('על הדף הזה יש גם פרק פודקאסט, להאזנה כאן או בספוטיפיי.');
  } else {
    parts.push('הדף ל' + e.name + ' טרם עלה לארכיון. שאר הדפים - כל חמשת חומשי תורה והחגים - נמצאים בארכיון המלא.');
  }
  return parts;
}

/* ---------- רכיבי HTML משותפים ---------- */
function iconSpan(name, size, extra) {
  return '<span class="icon" aria-hidden="true" style="--icon:url(\'/assets/icons/' + name +
    '.svg\');width:' + size + 'px;height:' + size + 'px' + (extra ? ';' + extra : '') + '"></span>';
}
const header = `<header class="site-header">
  <div class="container site-header__inner">
    <a href="/" class="wordmark">
      <span class="wordmark__title">${BRAND}</span>
      <span class="wordmark__sub">על פרשת השבוע · <span class="wordmark__byline">מאת ${AUTHOR}</span></span>
    </a>
    <nav class="site-nav" aria-label="ניווט ראשי">
      <a href="/">הארכיון</a>
      <a href="/p/">כל הדפים</a>
    </nav>
  </div>
</header>`;

const footer = `<footer class="site-footer">
  <div class="container site-footer__inner">
    <div>
      <div class="site-footer__brand">${BRAND_FULL}</div>
      <div class="site-footer__byline">מאת ${AUTHOR}</div>
    </div>
    <div style="display:flex;gap:16px;flex-wrap:wrap">
      <a href="/">הארכיון המלא</a>
      <a href="/p/">כל הדפים</a>
      <a href="/accessibility.html">הצהרת נגישות</a>
    </div>
  </div>
</footer>`;

function head(o) {
  const robots = o.noindex
    ? 'noindex, follow'
    : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';
  // כל תמונות השיתוף 1200×630 (scripts/make-share.mjs), ולכן המידות קבועות.
  // ?v= משתנה כשהתמונה מוחלפת: ווטסאפ ופייסבוק שומרים תמונה לפי הכתובת שלה.
  const image = o.image || abs('assets/og-image.jpg?v=2');
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${esc(CSP)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.description)}">
<meta name="author" content="${esc(AUTHOR)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${esc(o.url)}">
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:site_name" content="${esc(BRAND_FULL)}">
<meta property="og:title" content="${esc(o.ogTitle || o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${esc(o.ogUrl || o.url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:secure_url" content="${esc(image)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(o.imageAlt || BRAND_FULL)}">
<meta property="og:locale" content="he_IL">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.ogTitle || o.title)}">
<meta name="twitter:description" content="${esc(o.description)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.png" type="image/png" sizes="48x48">
<link rel="stylesheet" href="/styles.css">
<script type="application/ld+json">
${JSON.stringify(o.jsonld, null, 1)}
</script>
</head>
<body>
<a href="#main-content" class="skip-link">דלג לתוכן הראשי</a>
${header}`;
}

/* ---------- צמתים משותפים ל-JSON-LD ---------- */
const personNode = {
  '@type': 'Person',
  '@id': SITE + '/#author',
  name: AUTHOR,
  url: SITE + '/',
  jobTitle: 'כותב דפי פרשת השבוע',
  sameAs: ['https://ariel-parasha.blogspot.com/'].concat(SHOW_URL ? [SHOW_URL] : []),
};
const websiteNode = {
  '@type': 'WebSite',
  '@id': SITE + '/#website',
  url: SITE + '/',
  name: BRAND_FULL,
  alternateName: BRAND,
  description: TAGLINE + '. הארכיון המלא לפי חמשת חומשי תורה, חגים ומועדים.',
  inLanguage: 'he-IL',
  author: { '@id': SITE + '/#author' },
  publisher: { '@id': SITE + '/#author' },
};
/* webFeed מצביע לפיד RSS, לא לעמוד של התוכנית. כל עוד אין פיד - השדה יורד:
 * כתובת שגויה גרועה מהיעדר השדה, כי מי שמנסה לקרוא אותה כפיד מקבל HTML. */
const podcastNode = SHOW_URL ? Object.assign({
  '@type': 'PodcastSeries',
  '@id': SITE + '/#podcast',
  name: BRAND + ' - הפודקאסט',
  description: 'פרקי פודקאסט על דפי פרשת השבוע של ' + AUTHOR + '.',
  url: SHOW_URL,
  inLanguage: 'he-IL',
  author: { '@id': SITE + '/#author' },
}, FEED_URL ? { webFeed: FEED_URL } : null) : null;
const baseGraph = () => [websiteNode, personNode].concat(podcastNode ? [podcastNode] : []);

/* ---------- עמוד דף בודד ---------- */
function parashaPage(e, ogUrl) {
  const url = e.url;
  const text = sheetText(e.pdf);
  const sources = sheetSources(e.pdf);
  const pdfUrl = e.pdf ? abs(e.pdf) : null;
  const previewUrl = e.preview ? abs(e.preview) : null;
  const seferAnchor = '/#' + e.sefer.id;

  /* --- JSON-LD --- */
  const graph = baseGraph();
  graph.push({
    '@type': 'BreadcrumbList',
    '@id': url + '#breadcrumb',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'הארכיון', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'כל הדפים', item: SITE + '/p/' },
      { '@type': 'ListItem', position: 3, name: e.title },
    ],
  });
  const webPage = {
    '@type': 'WebPage',
    '@id': url + '#webpage',
    url: url,
    name: metaTitle(e),
    description: metaDescription(e),
    inLanguage: 'he-IL',
    isPartOf: { '@id': SITE + '/#website' },
    breadcrumb: { '@id': url + '#breadcrumb' },
    about: { '@type': 'Thing', name: e.title },
  };
  if (previewUrl) webPage.primaryImageOfPage = { '@id': url + '#primaryimage' };
  graph.push(webPage);

  if (previewUrl) {
    graph.push({
      '@type': 'ImageObject',
      '@id': url + '#primaryimage',
      url: previewUrl,
      contentUrl: previewUrl,
      caption: 'העמוד הראשון של ' + e.title,
      width: 720,
    });
  }
  if (pdfUrl) {
    graph.push({
      '@type': 'Article',
      '@id': url + '#article',
      headline: e.title,
      name: metaTitle(e),
      description: metaDescription(e),
      inLanguage: 'he-IL',
      articleSection: e.sefer.name,
      isPartOf: { '@id': SITE + '/#website' },
      mainEntityOfPage: { '@id': url + '#webpage' },
      author: { '@id': SITE + '/#author' },
      publisher: { '@id': SITE + '/#author' },
      about: { '@type': 'Thing', name: e.title },
      keywords: [e.title, e.name, 'פרשת השבוע', 'דף לשולחן שבת', e.sefer.name].join(', '),
      associatedMedia: { '@id': pdfUrl },
      image: previewUrl || undefined,
      wordCount: text
        ? text.paragraphs.join(' ').split(/\s+/).filter(Boolean).length
        : undefined,
    });
    graph.push({
      '@type': 'DigitalDocument',
      '@id': pdfUrl,
      name: e.title + ' (PDF)',
      url: pdfUrl,
      contentUrl: pdfUrl,
      encodingFormat: 'application/pdf',
      inLanguage: 'he-IL',
      author: { '@id': SITE + '/#author' },
    });
  }
  if (e.episode && podcastNode) {
    const epUrl = 'https://open.spotify.com/episode/' + e.episode;
    graph.push({
      '@type': 'PodcastEpisode',
      '@id': url + '#episode',
      name: 'פודקאסט - ' + e.title,
      url: epUrl,
      inLanguage: 'he-IL',
      partOfSeries: { '@id': SITE + '/#podcast' },
      author: { '@id': SITE + '/#author' },
      // בלי associatedMedia: הוא אמור להצביע לקובץ השמע עצמו, ואין לנו כזה -
      // הפרקים מתארחים בספוטיפיי, וכתובת הפרק היא עמוד, לא מדיה. ‎url למעלה
      // הוא השדה הנכון לעמוד הפרק.
    });
  }

  /* --- גוף העמוד --- */
  let main = '';
  main += `<main class="parasha-page container" id="main-content">
  <nav class="parasha-page__back" aria-label="מיקום בארכיון">
    ${iconSpan('chevron-left', 16, 'transform:scaleX(-1)')}
    <a href="/">הארכיון</a>
    <span aria-hidden="true">·</span>
    <a href="/p/">כל הדפים</a>
    <span aria-hidden="true">·</span>
    <a href="${esc(seferAnchor)}">${esc(e.sefer.name)}</a>
  </nav>
  <div class="parasha-page__head">
    <div>
      <div class="parasha-page__kicker">${esc(e.sefer.name)}</div>
      <h1>${esc(e.title)}</h1>
    </div>
    <div class="parasha-page__tools">${e.note ? `
      <span class="parasha-row__note">${esc(e.note)}</span>` : ''}
      <a class="btn btn--secondary btn--sm share-wa" href="${esc(waHref(e))}" target="_blank" rel="noopener noreferrer" aria-label="שיתוף ${esc(e.title)} בווטסאפ (נפתח בחלון חדש)">${iconSpan('whatsapp', 16)}שיתוף</a>
    </div>
  </div>

  <div class="parasha-page__grid">
    <div class="parasha-page__main">`;

  introText(e).forEach(t => { main += `\n      <p>${esc(t)}</p>`; });

  if (e.pdf) {
    if (e.preview) {
      main += `\n      <div class="parasha-page__doc">
        <a href="${esc(encodeURI('/' + e.pdf))}">
          <img class="parasha-page__preview" src="${esc(encodeURI('/' + e.preview))}"
               alt="העמוד הראשון של ${esc(e.title)}" width="720" loading="lazy">
        </a>
      </div>`;
    }
    main += `\n      <div class="parasha-page__actions">
        <a class="btn btn--primary" href="${esc(encodeURI('/' + e.pdf))}">${iconSpan('eye', 17)}צפייה בדף (PDF)</a>
        <a class="btn btn--secondary" href="${esc(encodeURI('/' + e.pdf))}" download>${iconSpan('download', 17)}הורדה</a>
        <a class="btn btn--ghost" href="/#p=${esc(encodeURIComponent(e.name))}">${iconSpan('book-open', 17)}לעמוד הדף באתר (תגובות)</a>
      </div>`;
  } else if (e.p.box) {
    main += `\n      <div class="parasha-page__actions">
        <a class="btn btn--secondary" href="${esc(e.p.box)}" target="_blank" rel="noopener noreferrer">${iconSpan('external-link', 17)}פתיחה ב-Box</a>
      </div>`;
  }

  if (text) {
    main += `\n      <details class="sheet-text">
        <summary>${iconSpan('book-open', 17)}<span>קריאת הדף כטקסט</span><span class="sheet-text__hint">בלי לפתוח PDF</span></summary>
        <div class="sheet-text__body">
          <p class="sheet-text__note">הטקסט חולץ אוטומטית מקובץ ה-PDF כדי לאפשר נגישות, לפיכך ייתכנו טעויות ושיבושים והנוסח המלא מופיע ב<a href="${esc(encodeURI('/' + e.pdf))}">דף עצמו</a>.</p>`;
    for (const n of text.notes || []) main += `\n          <p class="sheet-text__note">${esc(n)}</p>`;
    text.paragraphs.forEach((par, i) => {
      main += isQuote(par)
        ? `\n          <blockquote>${linkAnchors(par, s => s.para === i, sources)}</blockquote>`
        : `\n          <p>${linkAnchors(par, s => s.para === i, sources)}</p>`;
    });
    // הערות השוליים בסוף, ממוספרות כמו בדף - ולא באמצע הטקסט, בין עמוד לעמוד
    if (text.footnotes && text.footnotes.length) {
      main += `\n          <h3 class="sheet-text__fn-title">הערות שוליים</h3>\n          <ol class="sheet-text__fn">`;
      text.footnotes.forEach((f, k) => {
        main += `\n            <li><span class="sheet-text__fn-n">${esc(f.n ?? '')}</span>${linkAnchors(f.text, s => s.fn === k, sources)}</li>`;
      });
      main += `\n          </ol>`;
    }
    main += `\n        </div>
      </details>`;
  }


  if (e.riddle) {
    const r = e.riddle;
    const flat = s => s.replace(/\s+/g, ' ').trim();
    const img = r.img ? `<img class="riddle-box__img" src="${esc(encodeURI('/assets/riddles/' + r.img))}"
          alt="החידה כפי שהיא מופיעה בדף ${esc(e.name)}: ${esc(flat(r.q))}" loading="lazy">` : '';
    const text = (!r.img || r.withText)
      ? r.q.split('\n').map(line => `<p style="margin:0 0 6px">${esc(line)}</p>`).join('\n          ')
      : '';
    main += `\n      <section class="riddle-box" style="margin-top:8px">
        <h2 class="riddle-box__title">${iconSpan('lightbulb', 17)}חידה לשולחן שבת - ${esc(e.name)}</h2>
        <div class="riddle-box__body">
          ${img}${text}
        </div>
      </section>`;
  }

  let sourcesBox = '';
  if (sources) {
    sourcesBox += `\n      <details class="sheet-text sheet-sources">
        <summary>${iconSpan('file-text', 17)}<span>מקורות</span><span class="sheet-text__hint">${sources.length} מקורות מהדף, בנוסח ספריא</span></summary>
        <div class="sheet-text__body">
          <p class="sheet-text__note">המקורות שהדף מצטט, לפי סדר הופעתם. הנוסח מתוך <a href="https://www.sefaria.org.il/" target="_blank" rel="noopener">ספריא</a>.</p>
          <ol class="sources">`;
    for (const s of sources) {
      const lic = LICENSE_HE[s.license] || s.license;
      sourcesBox += `\n            <li class="source">
              <h3 class="source__ref"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.heRef)}</a></h3>
              <blockquote class="source__text">${esc(clip(s.he.join(' ')))}${s.he.join(' ').length > CLIP ? ` <a href="${esc(s.url)}" target="_blank" rel="noopener">המשך בספריא</a>` : ''}</blockquote>
              <p class="source__credit"><bdi>${esc(s.version)}</bdi>${lic && lic !== 'unknown' ? ' · ' + esc(lic) : ''}</p>
            </li>`;
    }
    sourcesBox += `\n          </ol>
        </div>
      </details>`;
  }

  main += `\n    </div>

    <aside class="parasha-page__aside">`;

  const ep = e.episode || e.pendingEpisode;
  if (ep) {
    const gate = e.pendingEpisode ? ` hidden data-podcast-from="${esc(e.episodeFrom)}"` : '';
    main += `
      <div class="parasha-page__podcast"${gate}>
        <div class="podcast">
          <div class="podcast__title">האזנה לפודקאסט</div>
          <iframe src="https://open.spotify.com/embed/episode/${esc(ep)}?utm_source=generator"
                  title="נגן ספוטיפיי - פודקאסט על ${esc(e.title)}" height="152" loading="lazy"
                  style="border-radius:12px" allow="encrypted-media"></iframe>
          <a class="podcast__link" href="https://open.spotify.com/episode/${esc(ep)}" target="_blank" rel="noopener noreferrer">פתיחת הפרק בספוטיפיי<span class="visually-hidden"> (נפתח בחלון חדש)</span></a>
        </div>
      </div>`;
  }
  if (!e.episode && SHOW_URL) {
    const until = e.pendingEpisode ? ` data-podcast-until="${esc(e.episodeFrom)}"` : '';
    main += `
      <div class="parasha-page__podcast"${until}>
        <div class="podcast">
          <div class="podcast__title">הפודקאסט</div>
          <a class="podcast__showlink" href="${esc(SHOW_URL)}" target="_blank" rel="noopener noreferrer">כל פרקי "${esc(BRAND)}" בספוטיפיי<span class="visually-hidden"> (נפתח בחלון חדש)</span></a>
        </div>
      </div>`;
  }

  // המקורות: בצד הדף, מתחת לפודקאסט. במסך צר הם עוברים אל מתחת ל-PDF (styles.css).
  main += sourcesBox;

  if (e.sefer.compilation && pdfExists(e.sefer.compilation)) {
    main += `
      <div class="side-card">
        <h2 class="side-card__title">האסופה המלאה</h2>
        <p style="margin:8px 0 0"><a href="${esc(encodeURI('/' + e.sefer.compilation))}" download>כל דפי ${esc(e.sefer.name)} בקובץ אחד (PDF)</a></p>
      </div>`;
  }

  main += `
      <nav class="side-card" aria-label="דפים סמוכים">
        <h2 class="side-card__title">דפים נוספים</h2>
        <ul style="list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px">`;
  if (e.prev) main += `\n          <li>הקודם: <a href="${esc(e.prev.href)}">${esc(e.prev.title)}</a></li>`;
  if (e.next) main += `\n          <li>הבא: <a href="${esc(e.next.href)}">${esc(e.next.title)}</a></li>`;
  main += `\n          <li><a href="/p/">כל ${entries.length} הדפים</a></li>
          <li><a href="/">הארכיון, החיפוש והרשמה לקבלת הדף בדוא"ל</a></li>
        </ul>
      </nav>
    </aside>
  </div>
</main>`;

  return head({
    title: metaTitle(e),
    ogTitle: e.title + ' - ' + BRAND,
    description: metaDescription(e),
    url: url,
    ogUrl: ogUrl,
    ogType: 'article',
    image: shareImage(e) || undefined,
    imageAlt: e.title + ' - ' + BRAND,
    noindex: !e.indexable,
    jsonld: { '@context': 'https://schema.org', '@graph': graph },
  }) + '\n' + main + '\n' + footer + '\n<script src="/js/a11y.js"></script>\n<script src="/js/analytics.js"></script>' +
    (e.pendingEpisode ? '\n<script src="/js/podcast-gate.js"></script>' : '') +
    // בעותק הלטיני אין דיווח לספריא: הוא יוצא פעם אחת, מהעמוד העברי
    (sources && !ogUrl ? '\n<script src="/js/sefaria-report.js" defer></script>' : '') + '\n</body>\n</html>\n';
}

/* ---------- מפת הארכיון: /p/ ---------- */
function indexPage() {
  const url = SITE + '/p/';
  const graph = baseGraph();
  graph.push({
    '@type': 'CollectionPage',
    '@id': url + '#webpage',
    url: url,
    name: 'כל הדפים - ' + BRAND_FULL,
    description: 'מפת הארכיון: קישור לכל אחד מ-' + entries.length + ' דפי פרשת השבוע והחגים של ' + AUTHOR + '.',
    inLanguage: 'he-IL',
    isPartOf: { '@id': SITE + '/#website' },
    mainEntity: { '@id': url + '#list' },
  });
  graph.push({
    '@type': 'ItemList',
    '@id': url + '#list',
    name: 'דפי פרשת השבוע והחגים',
    numberOfItems: entries.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    itemListElement: entries.map((e, i) => ({
      '@type': 'ListItem', position: i + 1, name: e.title, url: e.url,
    })),
  });

  let main = `<main class="site-main container" id="main-content" style="padding-block:32px 64px">
  <div class="parasha-page__head">
    <div>
      <div class="parasha-page__kicker">${esc(BRAND_FULL)}</div>
      <h1>כל הדפים</h1>
    </div>
  </div>
  <p style="max-width:70ch">כל ${entries.length} דפי פרשת השבוע והחגים של ${esc(AUTHOR)}, לפי סדר הארכיון. לכל דף עמוד משלו, ובו הדף לצפייה ולהורדה, פרק הפודקאסט אם קיים, והחידה שבדף.</p>
`;
  for (const sefer of DATA) {
    const list = entries.filter(e => e.sefer === sefer);
    if (!list.length) continue;
    main += `\n  <section class="sefer-section" id="${esc(sefer.id)}">
    <div class="section-header">
      <div>
        <h2>${esc(sefer.name)}</h2>
        <div class="section-header__subtitle">${list.length} דפים</div>
      </div>
    </div>
    <ul class="sefer-section__list">`;
    for (const e of list) {
      main += `
      <li class="parasha-row${e.pdf ? ' parasha-row--has-pdf' : ''}">
        <a class="parasha-row__link" href="${esc(e.url)}">
          <span class="parasha-row__head">
            ${iconSpan('file-text', 18).replace('class="icon"', 'class="icon parasha-row__icon"')}
            <span class="parasha-row__name">${esc(e.name)}</span>${e.note ? `<span class="parasha-row__note">${esc(e.note)}</span>` : ''}
          </span>
          <span class="parasha-row__meta">
            ${e.pdf ? '<span class="parasha-row__metaitem">דף לצפייה</span>' : '<span class="parasha-row__soon">בקרוב</span>'}
            ${e.episode ? '<span class="parasha-row__metaitem">פודקאסט</span>' : ''}
          </span>
        </a>
      </li>`;
    }
    main += `\n    </ul>
  </section>`;
  }
  main += '\n</main>';

  return head({
    title: 'כל הדפים - ' + BRAND_FULL,
    description: 'מפת הארכיון: כל ' + entries.length + ' דפי פרשת השבוע והחגים מאת ' + AUTHOR + ' - לכל דף עמוד משלו, לצפייה, להורדה ולהאזנה.',
    url: url,
    jsonld: { '@context': 'https://schema.org', '@graph': graph },
  }) + '\n' + main + '\n' + footer + '\n<script src="/js/a11y.js"></script>\n<script src="/js/analytics.js"></script>\n</body>\n</html>\n';
}

/* ---------- sitemap.xml ---------- */
function sitemap() {
  const urls = [
    { loc: SITE + '/', changefreq: 'weekly', priority: '1.0' },
    { loc: SITE + '/p/', changefreq: 'weekly', priority: '0.8' },
  ];
  entries.filter(e => e.indexable).forEach(e => {
    urls.push({ loc: e.url, changefreq: 'yearly', priority: '0.7' });
  });
  urls.push({ loc: SITE + '/accessibility.html', changefreq: 'yearly', priority: '0.3' });

  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<!-- נוצר ע"י scripts/build-pages.js - לא לערוך ידנית -->\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => '  <url>\n    <loc>' + esc(u.loc) + '</loc>\n' +
      '    <changefreq>' + u.changefreq + '</changefreq>\n' +
      '    <priority>' + u.priority + '</priority>\n  </url>').join('\n') +
    '\n</urlset>\n';
}

/* ---------- llms.txt ---------- */
function llmsTxt() {
  const L = [];
  L.push('# ' + BRAND_FULL);
  L.push('');
  L.push('> ' + TAGLINE + '. אתר הארכיון של דפי פרשת השבוע שכתב ' + AUTHOR +
    ' והפיץ בדוא"ל לאורך השנים: קריאה מחודשת בפסוקים, שאלות, מדרשים וחידות. ' +
    entries.length + ' דפים - חמשת חומשי תורה, חגים ומועדים. עברית.');
  L.push('');
  L.push('האתר סטטי וללא מנוי. לכל דף עמוד HTML משלו תחת /p/, ולצדו קובץ ה-PDF המלא של הדף.');
  L.push('התוכן פתוח לציטוט ולהפניה, בבקשה עם ייחוס ל' + AUTHOR + ' וקישור לעמוד הדף.');
  L.push('');
  L.push('## עיקרי האתר');
  L.push('');
  L.push('- [הארכיון](' + SITE + '/): עמוד הבית, חיפוש והפרשה הקרובה');
  L.push('- [כל הדפים](' + SITE + '/p/): מפת הארכיון, קישור לכל ' + entries.length + ' הדפים');
  if (SHOW_URL) L.push('- [הפודקאסט](' + SHOW_URL + '): פרקים על דפי הפרשה');
  L.push('- [הצהרת נגישות](' + SITE + '/accessibility.html)');
  L.push('- [הבלוג הישן](https://ariel-parasha.blogspot.com/): הארכיון שקדם לאתר');
  L.push('');
  for (const sefer of DATA) {
    const list = entries.filter(e => e.sefer === sefer);
    if (!list.length) continue;
    L.push('## ' + sefer.name);
    L.push('');
    for (const e of list) {
      const bits = [];
      if (e.pdf) bits.push('PDF: ' + abs(e.pdf)); else bits.push('הדף טרם עלה');
      if (e.episode) bits.push('פודקאסט: https://open.spotify.com/episode/' + e.episode);
      L.push('- [' + e.title + '](' + e.url + '): ' + bits.join(' · '));
    }
    L.push('');
  }
  return L.join('\n');
}

/* ---------- כתיבה ---------- */
function write(rel, content) {
  const file = path.join(out, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

let pages = 0;
for (const e of entries) {
  write(path.join('p', slug(e.name), 'index.html'), parashaPage(e));
  write(path.join('p', e.en, 'index.html'), parashaPage(e, e.shareUrl));
  const src = sheetSources(e.pdf);
  if (src) write(path.join('p', slug(e.name), 'sources.html'), sourcesReportPage(e, src));
  // מראה מקום שכבר אינו בפסקה (או בהערה) שלו - אחרי חילוץ מחדש של הטקסט - לא יהפוך לקישור.
  // לא מפיל את הבנייה, אבל צועק: מתקנים ב-scripts/sources/ ומריצים fetch.
  const txt = sheetText(e.pdf);
  for (const s of src || []) {
    if (!s.anchor || !txt) continue;
    const where = 'fn' in s ? (txt.footnotes || [])[s.fn] && txt.footnotes[s.fn].text : txt.paragraphs[s.para];
    if (!where || !where.includes(s.anchor)) {
      console.warn(`אזהרה: ${e.name}: מראה המקום "${s.anchor}" (${s.ref}) אינו במקומו בטקסט`);
    }
  }
  pages++;
}
write(path.join('p', 'index.html'), indexPage());
write('sitemap.xml', sitemap());
write('llms.txt', llmsTxt());

const indexable = entries.filter(e => e.indexable).length;
console.log('build-pages: ' + pages + ' עמודי דף (' + indexable + ' לאינדוקס), p/index.html, sitemap.xml, llms.txt → ' + path.relative(root, out) + '/');
if (pages !== 62) console.warn('  שימו לב: נוצרו ' + pages + ' עמודים ולא 62 - האם js/data.js השתנה?');
