"""מוסיף תוכן עניינים של Word לקובץ ההגהה, בלי לגעת בטקסט, במעקב השינויים או בהערות.

  python3 book/add_toc.py <קלט.docx> <פלט.docx>

תוכן העניינים הוא שדה TOC אמיתי (כותרות 1–2: הספרים והפרשות), עם קישור לכל פרק. הוא נכנס אחרי
ההקדמה, כמו בספר המודפס: אחרי הפסקה שבה כתוב "תוכן עניינים" אם יש כזו, ואם לא – לפני הכותרת הראשונה
של "ספר". הרשומות כתובות מראש (בלי מספרי עמודים), ו-updateFields גורם ל-Word להציע לעדכן את השדות
כשהקובץ נפתח – אז מתמלאים מספרי העמודים. הפסקאות בסגנונות TOC*/TOCHeading, ו-import_proof מדלג עליהן.
מריצים פעם אחת על כל קובץ (ריצה שנייה לא מוסיפה עוד תוכן: היא מזהה שדה TOC קיים ויוצאת).
"""
import re
import shutil
import sys
import zipfile

from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
q = lambda tag: f'{{{W}}}{tag}'
FONT = 'David'


def el(tag, attrs=None, *kids):
    e = etree.Element(q(tag), {q(k): v for k, v in (attrs or {}).items()})
    for k in kids:
        e.append(k)
    return e


def rpr(size, bold=False):
    r = el('rPr', None, el('rFonts', {'ascii': FONT, 'hAnsi': FONT, 'cs': FONT}))
    if bold:
        r.append(el('b')); r.append(el('bCs'))
    r.append(el('sz', {'val': str(size * 2)})); r.append(el('szCs', {'val': str(size * 2)}))
    r.append(el('rtl'))
    return r


def run(text, size=12, bold=False):
    t = el('t', None)
    t.text = text
    t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    return el('r', None, rpr(size, bold), t)


def fld(kind):
    return el('r', None, el('fldChar', {'fldCharType': kind}))


def para(style, *runs, page_break=False):
    ppr = el('pPr', None, el('pStyle', {'val': style}))
    if page_break:
        ppr.append(el('pageBreakBefore'))
    ppr.append(el('bidi'))
    ppr.append(el('jc', {'val': 'right'}))
    return el('p', None, ppr, *runs)


def final_text(p):
    """הטקסט של הפסקה אחרי כל השינויים (בלי מה שנמחק)."""
    return ''.join(t.text or '' for t in p.iter(q('t')))


def style_of(p):
    s = p.find(f'{q("pPr")}/{q("pStyle")}')
    return s.get(q('val')) if s is not None else ''


def add_styles(xml):
    root = etree.fromstring(xml)
    have = {s.get(q('styleId')) for s in root.iter(q('style'))}
    for sid, name, size, bold, indent in (('TOC1', 'toc 1', 12, True, 0), ('TOC2', 'toc 2', 12, False, 425)):
        if sid in have:
            continue
        ppr = el('pPr', None, el('tabs', None, el('tab', {'val': 'left', 'leader': 'dot', 'pos': '8494'})),
                 el('spacing', {'before': '60' if bold else '0', 'after': '20'}),
                 el('ind', {'start': str(indent)}), el('bidi'), el('jc', {'val': 'right'}))
        st = el('style', {'type': 'paragraph', 'styleId': sid}, el('name', {'val': name}),
                el('basedOn', {'val': 'Normal'}), el('next', {'val': 'Normal'}),
                el('uiPriority', {'val': '39'}), el('unhideWhenUsed'), ppr, rpr(size, bold))
        root.append(st)
    return etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)


def add_toc(xml):
    root = etree.fromstring(xml)
    body = root.find(q('body'))
    if any('TOC' in (t.text or '') for t in body.iter(q('instrText'))):
        return None
    ps = list(body.iter(q('p')))
    heads = [(style_of(p), final_text(p).strip()) for p in ps if style_of(p) in ('Heading1', 'Heading2')]
    heads = [(s, t) for s, t in heads if t]
    note = next((p for p in ps if 'תוכן עניינים' in final_text(p) and not style_of(p).startswith('Heading')), None)
    if note is not None:
        anchor, where = note, 'after'
    else:
        anchor = next(p for p in ps if style_of(p) == 'Heading1' and final_text(p).startswith('ספר'))
        where = 'before'
    new = [para('TOCHeading', run('תוכן העניינים', 20, True), page_break=True)]
    instr = el('instrText', None)
    instr.text = ' TOC \\o "1-2" \\h \\z \\u '
    instr.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    for i, (s, t) in enumerate(heads):
        lead = [fld('begin'), el('r', None, instr), fld('separate')] if i == 0 else []
        tail = [fld('end')] if i == len(heads) - 1 else []
        new.append(para('TOC1' if s == 'Heading1' else 'TOC2', *lead, run(t, 12, s == 'Heading1'), *tail))
    for p in (new if where == 'before' else reversed(new)):
        getattr(anchor, 'addprevious' if where == 'before' else 'addnext')(p)
    return etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True), len(heads)


def update_on_open(xml):
    root = etree.fromstring(xml)
    if root.find(q('updateFields')) is None:
        u = el('updateFields', {'val': 'true'})
        # לפי הסכֵמה updateFields בא אחרי ... hdrShapeDefaults/footnotePr ולפני compat; מספיק לפני compat
        compat = root.find(q('compat'))
        (compat.addprevious(u) if compat is not None else root.append(u))
    return etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)


def main(src, dst):
    tmp = dst + '.tmp'
    with zipfile.ZipFile(src) as zin:
        res = add_toc(zin.read('word/document.xml'))
        if res is None:
            print('יש כבר תוכן עניינים – לא שיניתי')
            return
        doc, n = res
        with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                data = zin.read(item.filename)
                if item.filename == 'word/document.xml':
                    data = doc
                elif item.filename == 'word/styles.xml':
                    data = add_styles(data)
                elif item.filename == 'word/settings.xml':
                    data = update_on_open(data)
                zout.writestr(item, data)
    shutil.move(tmp, dst)
    print(f'תוכן עניינים: {n} רשומות')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
