#!/usr/bin/env bash
# מרכיב את תיקיית dist/ — רק מה שצריך להיות מוגש לגולשים.
#
# Cloudflare Pages מגיש את כל תיקיית הפלט, ובברירת המחדל (שורש הריפו) הוא הגיש
# גם את worker/ ואת scripts/. אין שם סודות — המפתחות שמורים בנפרד ב-Cloudflare
# ולא בקבצים — אבל אין סיבה שקוד השרת וכלי הבנייה יהיו נגישים מהאתר.
#
# הגדרות בפרויקט ב-Cloudflare Pages:
#   Build command:            bash scripts/build-site.sh
#   Build output directory:   dist
set -euo pipefail

cd "$(dirname "$0")/.."
rm -rf dist
mkdir -p dist

# _routes.json: רק /api/* מפעיל את functions/ (המעבר לשרת הרשימה); כל השאר נשאר
# קבצים סטטיים, בלי לספור בקשות מול מכסת ה-Functions.
# קבצים בשורש. sitemap.xml ו-llms.txt אינם כאן — הם נוצרים למטה מ-js/data.js.
for f in index.html 404.html accessibility.html styles.css robots.txt \
         favicon.svg favicon.png CNAME _headers _routes.json; do
  [ -e "$f" ] && cp "$f" dist/
done

# קובץ אימות הבעלות של Search Console (שמו משתנה)
for f in google*.html; do
  [ -e "$f" ] && cp "$f" dist/
done

# תיקיות התוכן
cp -r js tokens assets dist/

# README-ים פנימיים בתוך assets אינם חלק מהאתר
find dist/assets -name 'README.md' -delete

# עמוד HTML אמיתי לכל דף (dist/p/<שם>/), מפת האתר ו-llms.txt.
# נוצרים ולא נשמרים בגיט — מקור האמת היחיד הוא js/data.js.
node scripts/build-pages.js dist

echo "dist/ מוכן:"
du -sh dist | sed 's/^/  /'
find dist -type f | wc -l | sed 's/^/  קבצים: /'

# אימות: מה שאסור שיוגש
for bad in dist/worker dist/scripts dist/.github dist/README.md; do
  if [ -e "$bad" ]; then echo "שגיאה: $bad נכלל בפלט" >&2; exit 1; fi
done
# אימות: מה שחייב להיות
for need in dist/index.html dist/404.html dist/js/site.js dist/js/riddles.js dist/styles.css \
            dist/_headers dist/_routes.json dist/assets/fonts/fonts.css dist/assets/sheet-text \
            dist/assets/og-image.jpg dist/assets/share dist/assets/icons/whatsapp.svg \
            dist/sitemap.xml dist/robots.txt dist/llms.txt dist/p/index.html; do
  if [ ! -e "$need" ]; then echo "שגיאה: $need חסר" >&2; exit 1; fi
done
# אימות: עמוד לכל דף שב-js/data.js
want=$(node -e 'global.window={};require("./js/data.js");
  const s=new Set();for(const f of window.PARASHA_DATA)for(const p of f.parshiot)s.add(p.name);
  console.log(s.size)')
# כל דף נוצר פעמיים: בכתובת העברית ובכתובת השיתוף הלטינית (/p/<en>/)
got=$(( $(find dist/p -mindepth 2 -name index.html | wc -l | tr -d ' ') / 2 ))
if [ "$want" != "$got" ]; then
  echo "שגיאה: נוצרו $got עמודי דף מתוך $want שב-js/data.js" >&2; exit 1
fi
# אימות: סקריפט הסטטיסטיקה מותר בכל מקום שמוגדר בו CSP. אם אחד מהם ישכח
# אותו, הדפדפן יחסום את הסקריפט בשקט — ושום ביקור לא ייספר.
for f in dist/_headers dist/index.html dist/accessibility.html "dist/p/index.html"; do
  if ! grep -q 'static.cloudflareinsights.com' "$f" || ! grep -q 'connect-src[^;]*cloudflareinsights.com' "$f"; then
    echo "שגיאה: ה-CSP ב-$f אינו מתיר את Cloudflare Web Analytics" >&2; exit 1
  fi
done
# אימות: לכל דף עם מקורות יש עמוד דיווח לספריא, וה-CSP שלו זהה לזה שב-_headers
# (שני ה-CSP חלים יחד; אם יפרדו, אחד יחסום את ה-Linker של השני בשקט).
src_csp=$(sed -n 's/^  Content-Security-Policy: \(default-src .none.*\)$/\1/p' dist/_headers | sort -u)
if [ "$(printf '%s\n' "$src_csp" | wc -l)" != 1 ]; then
  echo "שגיאה: שני הכללים של sources ב-_headers אינם עם אותו CSP" >&2; exit 1
fi
for d in $(grep -l 'sefaria-report.js' dist/p/*/index.html); do
  r="$(dirname "$d")/sources.html"
  if [ ! -e "$r" ]; then echo "שגיאה: $r חסר" >&2; exit 1; fi
  if ! grep -qF "content=\"$src_csp\"" "$r"; then
    echo "שגיאה: ה-CSP ב-$r אינו זהה לזה של /p/:name/sources.html ב-_headers" >&2; exit 1
  fi
done
echo "  אימות עבר ($got עמודי דף)"
