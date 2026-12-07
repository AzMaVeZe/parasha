#!/usr/bin/env node
/* תמונות שער לפרקי הפודקאסט של "בין הנכתב לנגלה" בספוטיפיי: רקע כחול במסגרת זהב,
 * פס ותגית בצבע החומש, שם הפרשה בקרם במרכז, פסוק הפתיחה, שם הסדרה והשנה.
 *
 * כל הטקסט נכתב כאן ב-HTML עם הגופנים של האתר ולא בתוך איור: מודלי תמונה
 * משבשים עברית, וכך הכתיב והניקוד נשארים נכונים.
 *
 * הפסוק והשנה מ-scripts/sheets.mjs. line הוא משפט אופציונלי שבא במקום הפסוק
 * (משפט מפתח או תמיהה מהדף, או שאלה שנוסחה לפי התוכן) ונכנס רק אחרי אישור
 * של אריאל.
 *
 * הרצה:
 *   node scripts/make-covers.mjs                 PNG ב-3000×3000 ל-assets/covers/ (נדרש playwright)
 *   node scripts/make-covers.mjs --dc <תיקייה>   לוחות .dc.html ל-Claude Design
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SHEETS } from './sheets.mjs';
import { BOOK_COLOR } from './brand.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BYLINE = 'אריאל ז\'יטניצקי';
const SIZE = 1000;                       // פיקסלים לוגיים; הייצוא מוכפל פי 3

// כרטיס לכל דף שב-js/data.js: דף אחד יכול לשמש שתי פרשות (ויקהל-פקודי), ואז
// הכותרת מחברת את שתיהן והפסוק הוא של הראשונה. LINES - המשפט לפאנל הכחול,
// לפי שם הקובץ; נכנס רק אחרי שאריאל אישר אותו.
const LINES = {};
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'), ctx);
const COVERS = [];
for (const sefer of ctx.window.PARASHA_DATA) {
  for (const p of sefer.parshiot) {
    if (!p.pdf) continue;
    const file = path.basename(p.pdf, '.pdf');
    const seen = COVERS.find(c => c.file === file);
    if (seen) {
      if (sefer.id !== 'chagim' && seen.book === sefer.name) seen.title += '-' + p.name;
      continue;
    }
    COVERS.push({ file, title: p.name.replace(/(?<=[א-ת])"(?=[א-ת])/g, '״'), book: sefer.id === 'chagim' ? '' : sefer.name,
      color: BOOK_COLOR[sefer.id] || '#B8860B',
      ...SHEETS[p.name], line: LINES[file] || '' });
  }
}

/* הכרטיס עצמו: סגנון inline בלבד, כדי שיהיה ניתן לעריכה בלוח העיצוב.
 * כיוון A מסבב העיצוב של דצמבר 2026: רקע כחול מלא ושם הפרשה בקרם במרכז, כי ברשימת
 * הפרקים בספוטיפיי (כ-60 פיקסלים) רק השם נקרא. פס ותגית בצבע החומש (scripts/brand.mjs). */
const card = c => `<div style="width:${SIZE}px;height:${SIZE}px;box-sizing:border-box;background:#14294D;position:relative;overflow:hidden;font-family:'Assistant',Arial,sans-serif">
  <div style="position:absolute;inset:36px;border:3px solid #D4A93C;border-radius:6px"></div>
  <div style="position:absolute;top:0;right:0;width:100%;height:24px;background:${c.color}"></div>
  <div style="position:absolute;top:96px;right:90px;left:90px;display:flex;justify-content:space-between;align-items:center">
    <div style="font-size:44px;font-weight:700;color:#D4A93C">${c.book ? 'פרשת השבוע' : 'חגים ומועדים'}</div>
${c.book ? `    <div style="font-size:38px;font-weight:700;color:#fff;background:${c.color};border-radius:999px;padding:6px 30px">${c.book.replace(/^ספר /, '')}</div>` : ''}
  </div>
  <div style="position:absolute;top:250px;right:70px;left:70px;height:440px;display:flex;align-items:center;justify-content:center">
    <div data-fit style="font-family:'Frank Ruhl Libre',Georgia,serif;font-weight:900;font-size:430px;line-height:1;color:#F7F2E7;white-space:nowrap;text-align:center">${c.title}</div>
  </div>
  ${(c.line || c.verse) ? `<div style="position:absolute;top:705px;right:110px;left:110px;text-align:center;font-family:'David Libre','Frank Ruhl Libre',serif;font-weight:700;font-size:40px;line-height:1.3;color:#C9D3E3;text-wrap:balance">${c.line || c.verse}</div>` : ''}
  <div style="position:absolute;bottom:96px;right:90px;left:90px;display:flex;justify-content:space-between;align-items:baseline">
    <div style="font-family:'Frank Ruhl Libre',Georgia,serif;font-weight:700;font-size:52px;color:#F7F2E7">בין הנכתב לנגלה</div>
    <div style="font-size:44px;font-weight:700;color:#D4A93C">${c.year || ''}</div>
  </div>
</div>`;

/* לוח Design Component: אותו כרטיס, עם הגופנים מ-Google Fonts */
const dc = c => `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<title>שער הפרק - ${c.title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;600;700&family=Frank+Ruhl+Libre:wght@500;700;900&display=swap">
<style>
body{margin:0}
</style>
</helmet>
${card(c)}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${SIZE},"height":${SIZE}}}'>
class Component extends DCLogic {
  renderVals() { return {}; }
}
</script>
</body>
</html>
`;

const dcIdx = process.argv.indexOf('--dc');
if (dcIdx > -1) {
  const dir = path.resolve(process.argv[dcIdx + 1] || '.');
  fs.mkdirSync(path.join(dir, 'project'), { recursive: true });
  const names = COVERS.map((c, i) => ({ name: (i ? `Cover${i + 1}` : 'Main') + '.dc.html', c }));
  for (const { name, c } of names) fs.writeFileSync(path.join(dir, 'project', name), dc(c));
  console.log(names.map(n => n.name).join('\n'));
} else {
  const { chromium } = await import('playwright');
  const out = path.join(root, 'assets/covers');
  fs.mkdirSync(out, { recursive: true });
  const fonts = pathToFileURL(path.join(root, 'assets/fonts/fonts.css')).href;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const ctx = await browser.newContext({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 3 });
  for (const c of COVERS) {
    const p = await ctx.newPage();
    // מקובץ ולא מ-setContent: דף about:blank אינו רשאי לטעון גופנים מ-file://
    const tmp = path.join(os.tmpdir(), 'parasha-cover.html');
    fs.writeFileSync(tmp, `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8">
      <link rel="stylesheet" href="${fonts}"><style>body{margin:0}</style></head><body>${card(c)}</body></html>`);
    await p.goto(pathToFileURL(tmp).href);
    await p.evaluate(async () => {
      await document.fonts.ready;
      // שם ארוך (אחרי מות-קדושים) מוקטן עד שהוא נכנס בשורה אחת
      for (const el of document.querySelectorAll('[data-fit]')) {
        let size = parseFloat(getComputedStyle(el).fontSize);
        while (el.scrollWidth > el.parentElement.clientWidth && size > 80) el.style.fontSize = (size -= 6) + 'px';
      }
    });
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, c.file + '.png') });
    await p.close();
    console.log('✓', c.file);
  }
  await browser.close();
}
