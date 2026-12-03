"""מתקן את כיוון הריצות העבריות בקובץ Word של ההגהה, בלי לגעת בתוכן או בשינויים של אריאל.

  python3 book/fix_docx_rtl.py <קלט.docx> <פלט.docx>

הבעיה (29.11.2026, וישב): בפסקה שיש בה גם אותיות לטיניות ("Lavan Goats&Sheeps Ltd.") הריצות העבריות
נכתבו בלי <w:rtl/>. Word מסדר רצף של ריצות כאלה משמאל לימין, ולכן בשורה שבה נפגשים עברית ואנגלית
חלקי המשפט מתחלפים ("קפיצות" של שורה). התיקון: <w:rtl/> על כל ריצה שיש בה אותיות עבריות ואין בה
אותיות לטיניות או ספרות – ב-document.xml וב-footnotes.xml. ריצות לטיניות וספרות נשארות בלי הסימון.
עובד גם על קובץ שאריאל כבר התחיל לערוך: מעקב השינויים וההערות נשמרים כמו שהם.
"""
import re
import shutil
import sys
import zipfile

from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
q = lambda tag: f'{{{W}}}{tag}'
HEB = re.compile('[א-ת]')
LTR = re.compile('[A-Za-z0-9]')
AFTER_RTL = {q(t) for t in ('cs', 'em', 'lang', 'eastAsianLayout', 'specVanish', 'oMath')}


def fix(xml):
    root = etree.fromstring(xml)
    n = 0
    for r in root.iter(q('r')):
        text = ''.join(t.text or '' for t in r if t.tag in (q('t'), q('delText')))
        if not HEB.search(text) or LTR.search(text):
            continue
        rpr = r.find(q('rPr'))
        if rpr is None:
            rpr = etree.Element(q('rPr'))
            r.insert(0, rpr)
        if rpr.find(q('rtl')) is not None:
            continue
        el = etree.Element(q('rtl'))
        later = [c for c in rpr if c.tag in AFTER_RTL]   # הסדר לפי הסכֵמה: rtl לפני cs, lang...
        if later:
            later[0].addprevious(el)
        else:
            rpr.append(el)
        n += 1
    return etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True), n


def main(src, dst):
    tmp = dst + '.tmp'
    total = 0
    with zipfile.ZipFile(src) as zin, zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename in ('word/document.xml', 'word/footnotes.xml'):
                data, n = fix(data)
                total += n
                print(f'{item.filename}: {n} ריצות עבריות סומנו rtl')
            zout.writestr(item, data)
    shutil.move(tmp, dst)
    return total


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
