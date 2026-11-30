// עמוד התוכנית המלא בספוטיפיי (כל הפרקים, לא רק אלה שקושרו לשורה):
window.SPOTIFY_SHOW_URL = 'https://open.spotify.com/show/033Slu47b23754GaMTuroo';

// פיד ה-RSS של הפודקאסט. ריק עד שיידלק RSS Distribution ב-Spotify for
// Creators (ראו docs/podcast-distribution.md). זו הכתובת שנכנסת ל-webFeed
// בנתונים המובנים ול-<link rel="alternate"> - שתיהן חייבות פיד אמיתי, לא
// עמוד HTML, אחרת מנועי חיפוש ומדריכי פודקאסטים מנסים לפרסר אותו ונכשלים.
// כשמדליקים: לעדכן כאן, ואותה כתובת גם ב-index.html (הבנייה תזכיר).
window.PODCAST_FEED_URL = '';

// כתובת ה-Worker שמטפל בהרשמה לרשימת התפוצה (ראו worker/README.md).
// לדוגמה: 'https://parasha-newsletter.username.workers.dev'
// כל עוד ריק - טופס ההרשמה מוסתר ומוצגת הודעת "בקרוב".
// דרך הכתובת של האתר ולא ישירות ל-workers.dev, שחסום אצל חלק מהגולשים -
// ראו functions/api/[[path]].js
window.SUBSCRIBE_API = '/api';
// התגובות רצות על אותו Worker (נתיב /comments), ולכן אין כאן מה להגדיר.
// כל תגובה נכנסת כ"ממתינה", אריאל מאשר אותה מהמייל או מ-/admin, ורק אז היא מופיעה.

const B = id => 'https://www.box.net/shared/' + id;
// קובץ מקומי בארכיון האתר. שורה מקבלת כפתורי צפייה/הורדה רק אם הקובץ אכן קיים
// ב-assets/pdfs (נבדק בזמן טעינה), כך שאפשר להוסיף קבצים בהדרגה בלי לגעת בקוד.
const P = f => 'assets/pdfs/' + f;

// פודקאסט לכל דף - שני מקורות אפשריים, לפי סדר עדיפות:
// 1. spotify: 'https://open.spotify.com/episode/...' - מוטמע כנגן ספוטיפיי + קישור לפתיחה באפליקציה.
//    פרק מתוזמן: גם spotifyFrom: '2026-12-13T08:00:00+02:00' - הנגן מוצג רק מרגע השחרור.
// 2. audio: 'שם-קובץ.m4a' או כתובת מלאה - קובץ מקומי מפורש.
// 3. בלי שדה בכלל: קובץ מקומי לפי שם ה-PDF ב-assets/audio (למשל bereshit-נח.m4a).
// כפתור "האזנה" מופיע אוטומטית רק כשיש מקור זמין בפועל.

// en: השם בתעתיק לטיני. ממנו כתובת השיתוף /p/<en>/ (למשל /p/vayeshev/), עותק
// של העמוד העברי בכתובת באותיות לטיניות בלבד. ווטסאפ לא תמיד מציג תצוגה
// מקדימה לקישור עם אותיות עבריות בכתובת. חובה לכל שורה, וייחודי (הבנייה בודקת).

window.PARASHA_DATA = [
 { id: 'bereshit', name: 'ספר בראשית', compilation: P('sefer-בראשית.pdf'), parshiot: [
  { name: 'בראשית', en: 'bereshit', box: B('pztmqj0ulp'), pdf: P('bereshit-בראשית.pdf'), spotify: 'https://open.spotify.com/episode/0lovHgQja3i0nQpSDCNgn3' },
  { name: 'נח', en: 'noach', box: B('8fzottnpz9'), pdf: P('bereshit-נח.pdf'), spotify: 'https://open.spotify.com/episode/66dyVIWrqUBKmuRTZh4fBt' },
  { name: 'לך לך', en: 'lech-lecha', box: B('7taibkmo3b'), pdf: P('bereshit-לך-לך.pdf'), spotify: 'https://open.spotify.com/episode/6dCdj1CaZNvN2GS7ef3jAY' },
  { name: 'וירא', en: 'vayera', box: B('hp2ovnivbq'), pdf: P('bereshit-וירא.pdf'), spotify: 'https://open.spotify.com/episode/46c0HffJqLiwD7qJgJOSbv' },
  { name: 'חיי שרה', en: 'chayei-sara', box: B('uaf9u05b67'), pdf: P('bereshit-חיי-שרה.pdf'), spotify: 'https://open.spotify.com/episode/0ppFcEziOE2qSsVbeSlGui' },
  { name: 'תולדות', en: 'toldot', box: B('fa9s1rnhmj'), pdf: P('bereshit-תולדות.pdf'), spotify: 'https://open.spotify.com/episode/2dUsJVjW7vuDxTDJ0UakaZ' },
  { name: 'ויצא', en: 'vayetze', box: B('t6azco76b4'), pdf: P('bereshit-ויצא.pdf'), spotify: 'https://open.spotify.com/episode/4eoti9QbtNPXvCKKGalyUB' },
  { name: 'וישלח', en: 'vayishlach', box: B('qsydaxq39q'), pdf: P('bereshit-וישלח.pdf'), spotify: 'https://open.spotify.com/episode/4odxNvgUS5upavORemn2gw' },
  { name: 'וישב', en: 'vayeshev', box: B('36zdx81vqr'), pdf: P('bereshit-וישב.pdf'), spotify: 'https://open.spotify.com/episode/5laeFHTpyu54kJY4tHUf7I' },
  { name: 'מקץ', en: 'miketz', box: B('divfe8qyb3'), pdf: P('bereshit-מקץ.pdf'), spotify: 'https://open.spotify.com/episode/2gQK3OoPs1p4855EUSCROn' },
  { name: 'ויגש', en: 'vayigash', box: B('l7y1v36820'), pdf: P('bereshit-ויגש.pdf'), spotify: 'https://open.spotify.com/episode/6JVfEzLZkCdjRJV9sCuJgw', spotifyFrom: '2026-12-13T08:00:00+02:00' },
  { name: 'ויחי', en: 'vayechi', box: B('qa92ennyuc'), pdf: P('bereshit-ויחי.pdf'), spotify: 'https://open.spotify.com/episode/0gzRVDq4Gq0P8X5nJJ1kC2', spotifyFrom: '2026-12-20T08:00:00+02:00' } ] },
 { id: 'shmot', name: 'ספר שמות', compilation: P('sefer-שמות.pdf'), parshiot: [
  { name: 'שמות', en: 'shemot', box: B('xfgl8q1ql6'), pdf: P('shmot-שמות.pdf'), spotify: 'https://open.spotify.com/episode/05YILH9WcwrKbhDjf52BC3' },
  { name: 'וארא', en: 'vaera', box: B('j07xoxj06q'), pdf: P('shmot-וארא.pdf'), spotify: 'https://open.spotify.com/episode/1GzqDuNrgHkCuWHOTFmJE9', spotifyFrom: '2027-01-03T08:00:00+02:00' },
  { name: 'בא', en: 'bo', box: B('ihl79iempt'), pdf: P('shmot-בא.pdf'), spotify: 'https://open.spotify.com/episode/6ZRZr2MD1jJcv4QkjenjWg', spotifyFrom: '2027-01-10T08:00:00+02:00' },
  { name: 'בשלח', en: 'beshalach', box: B('9k7hx5r0td'), pdf: P('shmot-בשלח.pdf'), spotify: 'https://open.spotify.com/episode/7w9t43fGNulOUragOqb0t1', spotifyFrom: '2027-01-17T08:00:00+02:00' },
  { name: 'יתרו', en: 'yitro', box: B('t319rsc6d5'), pdf: P('shmot-יתרו.pdf'), spotify: 'https://open.spotify.com/episode/3VbZxEt69WsuAN87JMN9wG', spotifyFrom: '2027-01-24T08:00:00+02:00' },
  { name: 'משפטים', en: 'mishpatim', box: B('mhz8ay1jrk'), pdf: P('shmot-משפטים.pdf'), spotify: 'https://open.spotify.com/episode/2DBW77VXKMjkxkLNQi7qVa', spotifyFrom: '2027-01-31T08:00:00+02:00' },
  { name: 'תרומה', en: 'teruma', box: B('602bf5qjgf'), pdf: P('shmot-תרומה.pdf'), spotify: 'https://open.spotify.com/episode/7gQ8ZeveEm8wznyGDV0f5J', spotifyFrom: '2027-02-07T08:00:00+02:00' },
  { name: 'תצוה', en: 'tetzave', box: B('vpxgn200cz'), pdf: P('shmot-תצוה.pdf'), note: 'עם פורים', spotify: 'https://open.spotify.com/episode/3hqE18aXiPSwlH4lMKNinp', spotifyFrom: '2027-02-14T08:00:00+02:00' },
  { name: 'כי תשא', en: 'ki-tisa', box: B('0jtsjz47rn'), pdf: P('shmot-כי-תשא.pdf'), spotify: 'https://open.spotify.com/episode/3rOkdh1qDLwPlJvchzDgGU', spotifyFrom: '2027-02-21T08:00:00+02:00' },
  { name: 'ויקהל', en: 'vayakhel', box: B('t6kxh7srlh'), pdf: P('shmot-ויקהל-פקודי.pdf'), note: 'עם פקודי', spotify: 'https://open.spotify.com/episode/74Zv2V7QRJNSpr52mGmVjR', spotifyFrom: '2027-02-28T08:00:00+02:00' },
  { name: 'פקודי', en: 'pekudei', box: B('t6kxh7srlh'), pdf: P('shmot-ויקהל-פקודי.pdf'), note: 'עם ויקהל', spotify: 'https://open.spotify.com/episode/74Zv2V7QRJNSpr52mGmVjR', spotifyFrom: '2027-02-28T08:00:00+02:00' } ] },
 { id: 'vayikra', name: 'ספר ויקרא', compilation: P('sefer-ויקרא.pdf'), parshiot: [
  { name: 'ויקרא', en: 'vayikra', box: B('htftjts84g'), pdf: P('vayikra-ויקרא.pdf'), spotify: 'https://open.spotify.com/episode/50yFrXsKOz8sipIykodjeu' },
  { name: 'צו', en: 'tzav', box: B('n3c3cqmgrj'), pdf: P('vayikra-צו.pdf'), spotify: 'https://open.spotify.com/episode/27eipqUtiZrwy851e6h39D', spotifyFrom: '2027-03-21T08:00:00+02:00' },
  { name: 'שמיני', en: 'shemini', box: B('zpnf59qvns'), pdf: P('vayikra-שמיני.pdf'), spotify: 'https://open.spotify.com/episode/6CEkJ8JjU0hZ2WKiL4ujuS', spotifyFrom: '2027-03-28T08:00:00+02:00' },
  { name: 'תזריע', en: 'tazria', box: B('ux61fbljxp'), pdf: P('vayikra-תזריע-מצורע.pdf'), note: 'עם מצורע', spotify: 'https://open.spotify.com/episode/5hX8zl8SZQUrT22LqJwddP', spotifyFrom: '2027-04-04T08:00:00+02:00' },
  { name: 'מצורע', en: 'metzora', box: B('ux61fbljxp'), pdf: P('vayikra-תזריע-מצורע.pdf'), note: 'עם תזריע', spotify: 'https://open.spotify.com/episode/5hX8zl8SZQUrT22LqJwddP', spotifyFrom: '2027-04-04T08:00:00+02:00' },
  { name: 'אחרי מות', en: 'acharei-mot', box: B('35l04pub1f'), pdf: P('vayikra-אחרי-מות-קדושים.pdf'), note: 'עם קדושים', spotify: 'https://open.spotify.com/episode/0q2lln45Y783PPYmROsOjz', spotifyFrom: '2027-04-25T08:00:00+02:00' },
  { name: 'קדושים', en: 'kedoshim', box: B('35l04pub1f'), pdf: P('vayikra-אחרי-מות-קדושים.pdf'), note: 'עם אחרי מות', spotify: 'https://open.spotify.com/episode/0q2lln45Y783PPYmROsOjz', spotifyFrom: '2027-04-25T08:00:00+02:00' },
  { name: 'אמור', en: 'emor', box: B('m1nb9pl4h2'), pdf: P('vayikra-אמור.pdf'), spotify: 'https://open.spotify.com/episode/3tdPThkCI7Rfay0pJxN9Se', spotifyFrom: '2027-05-09T08:00:00+02:00' },
  { name: 'בהר סיני', en: 'behar', box: B('jdnp24jl98'), pdf: P('vayikra-בהר-בחוקותי.pdf'), note: 'עם בחוקותי', spotify: 'https://open.spotify.com/episode/4zszniZ6nmHxkGAIwG0dky', spotifyFrom: '2027-05-16T08:00:00+02:00' },
  { name: 'בחוקותי', en: 'bechukotai', box: B('jdnp24jl98'), pdf: P('vayikra-בהר-בחוקותי.pdf'), note: 'עם בהר', spotify: 'https://open.spotify.com/episode/4zszniZ6nmHxkGAIwG0dky', spotifyFrom: '2027-05-16T08:00:00+02:00' } ] },
 { id: 'bamidbar', name: 'ספר במדבר', parshiot: [
  { name: 'במדבר', en: 'bamidbar', box: B('d4l93mmm9v'), pdf: P('bamidbar-במדבר.pdf'), spotify: 'https://open.spotify.com/episode/6LkLCj5hp8ZTokCouemaKN' },
  { name: 'נשא', en: 'nasso', box: B('gjy2ifq026'), pdf: P('bamidbar-נשא.pdf'), spotify: 'https://open.spotify.com/episode/4MaB6qeom8G8pcHWLOdUfL', spotifyFrom: '2027-06-06T08:00:00+02:00' },
  { name: 'בהעלותך', en: 'behaalotecha', box: B('g1tupdv2a4'), pdf: P('bamidbar-בהעלותך.pdf'), spotify: 'https://open.spotify.com/episode/0a1Zy5CWURItQNEJCrPG1j', spotifyFrom: '2027-06-13T08:00:00+02:00' },
  { name: 'שלח לך', en: 'shelach', box: B('r83vpzrf1h'), pdf: P('bamidbar-שלח-לך.pdf'), spotify: 'https://open.spotify.com/episode/51s1SRbT16paHojBBTs3F3', spotifyFrom: '2027-06-20T08:00:00+02:00' },
  { name: 'קרח', en: 'korach', box: B('2c53obrtmp'), pdf: P('bamidbar-קרח.pdf'), spotify: 'https://open.spotify.com/episode/6yWWcV7OonWNST93ZnfMIp', spotifyFrom: '2027-06-27T08:00:00+02:00' },
  { name: 'חקת', en: 'chukat', box: B('ie6m3ej27c'), pdf: P('bamidbar-חקת.pdf'), spotify: 'https://open.spotify.com/episode/4aGP9R8Il6S8YZICHKSWgL', spotifyFrom: '2027-07-04T08:00:00+02:00' },
  { name: 'בלק', en: 'balak', box: B('1xna6q7itd'), pdf: P('bamidbar-בלק.pdf'), spotify: 'https://open.spotify.com/episode/40PloRmCgP1jkHzMuOckBV', spotifyFrom: '2027-07-11T08:00:00+02:00' },
  { name: 'פינחס', en: 'pinchas', box: B('d6mqsne71r'), pdf: P('bamidbar-פינחס.pdf'), spotify: 'https://open.spotify.com/episode/5sQi06gKvYxD5ggIWXFnoe', spotifyFrom: '2027-07-18T08:00:00+02:00' },
  { name: 'מטות', en: 'matot', box: B('1za94r0ral'), pdf: P('bamidbar-מטות-מסעי.pdf'), note: 'עם מסעי', spotify: 'https://open.spotify.com/episode/1PvLORSztx6ipNuCy6LFIr', spotifyFrom: '2027-07-25T08:00:00+02:00' },
  { name: 'מסעי', en: 'masei', box: B('1za94r0ral'), pdf: P('bamidbar-מטות-מסעי.pdf'), note: 'עם מטות', spotify: 'https://open.spotify.com/episode/1PvLORSztx6ipNuCy6LFIr', spotifyFrom: '2027-07-25T08:00:00+02:00' } ] },
 { id: 'devarim', name: 'ספר דברים', parshiot: [
  { name: 'דברים', en: 'devarim', box: B('6q99obje57'), pdf: P('devarim-דברים.pdf'), spotify: 'https://open.spotify.com/episode/1j7U02WHx7rvlduZkfwam5', spotifyFrom: '2027-08-01T08:00:00+02:00' },
  { name: 'ואתחנן', en: 'vaetchanan', box: B('7pp4mr4qzn'), pdf: P('devarim-ואתחנן.pdf'), spotify: 'https://open.spotify.com/episode/4aO5YhdafnBWb0TrO9la75' },
  { name: 'עקב', en: 'eikev', box: B('r0sc7opv2s'), pdf: P('devarim-עקב.pdf'), note: 'עם ט"ו באב', spotify: 'https://open.spotify.com/episode/2Gn2Un5ylM734C88ijStrV' },
  { name: 'ראה', en: 'reeh', box: B('qi7xhzafmj'), pdf: P('devarim-ראה.pdf'), spotify: 'https://open.spotify.com/episode/205LA2o3PU84d5VVmkUsIV' },
  { name: 'שופטים', en: 'shoftim', box: B('7lh0akhdvd'), pdf: P('devarim-שופטים.pdf'), spotify: 'https://open.spotify.com/episode/5awFggpT9TgSVzAkXoaGYT' },
  { name: 'כי תצא', en: 'ki-tetze', box: B('mkchdf5y6b'), pdf: P('devarim-כי-תצא.pdf'), spotify: 'https://open.spotify.com/episode/4irSci6Ol4Lc4ygLUM5TJV' },
  { name: 'כי תבוא', en: 'ki-tavo', box: B('f0tht066j4'), pdf: P('devarim-כי-תבוא.pdf'), spotify: 'https://open.spotify.com/episode/4hN2anRhv17x993qG30O2D' },
  { name: 'ניצבים', en: 'nitzavim', box: B('t5fs6xj46m'), pdf: P('devarim-ניצבים-וילך.pdf'), note: 'כולל וילך', spotify: 'https://open.spotify.com/episode/0VdruIWMOwDZuMAgOfHUXs' },
  { name: 'וילך', en: 'vayelech', box: B('t5fs6xj46m'), pdf: P('devarim-ניצבים-וילך.pdf'), note: 'עם ניצבים', spotify: 'https://open.spotify.com/episode/0VdruIWMOwDZuMAgOfHUXs' },
  { name: 'האזינו', en: 'haazinu', box: B('z93ie1dfsq'), pdf: P('devarim-האזינו.pdf'), spotify: 'https://open.spotify.com/episode/1Bp0WXbdmtiMZ7NK4zAnoB', spotifyFrom: '2027-10-03T08:00:00+02:00' },
  { name: 'וזאת הברכה', en: 'vezot-haberacha', box: B('jm08kfgamj'), pdf: P('devarim-וזאת-הברכה.pdf'), note: 'עם הושענא רבה', spotify: 'https://open.spotify.com/episode/1Bp0WXbdmtiMZ7NK4zAnoB', spotifyFrom: '2027-10-03T08:00:00+02:00' } ] },
 { id: 'chagim', name: 'חגים ומועדים', parshiot: [
  { name: 'ראש השנה', en: 'rosh-hashana', box: B('zygnmiucpj'), pdf: P('chagim-ראש-השנה.pdf'), spotify: 'https://open.spotify.com/episode/6mqMtjQ7YUOPbphSVdg1Uv' },
  { name: 'יום כיפור', en: 'yom-kippur' },
  { name: 'סוכות', en: 'sukkot', box: B('0x9rly4uzc'), pdf: P('chagim-סוכות.pdf'), spotify: 'https://open.spotify.com/episode/6bFs9UUmrNPKbn1bzG0f6p' },
  { name: 'הושענא רבה', en: 'hoshana-raba', box: B('jm08kfgamj'), pdf: P('devarim-וזאת-הברכה.pdf'), note: 'עם וזאת הברכה', spotify: 'https://open.spotify.com/episode/1Bp0WXbdmtiMZ7NK4zAnoB', spotifyFrom: '2027-10-03T08:00:00+02:00' },
  { name: 'פורים', en: 'purim', box: B('ezfumqd0o0'), pdf: P('chagim-פורים.pdf') },
  { name: 'פסח', en: 'pesach', box: B('eqdf28g8en'), pdf: P('chagim-פסח.pdf') },
  { name: 'תשעה באב', en: 'tisha-bav', pdf: P('chagim-תשעה-באב.pdf'), spotify: 'https://open.spotify.com/episode/5CUr7AtRWxBH6GskgyYk82' },
  { name: 'ט"ו באב', en: 'tu-bav', box: B('6ys9a99z0t'), pdf: P('chagim-טו-באב.pdf'), spotify: 'https://open.spotify.com/episode/2YyvxNaZlQT5IGpwnqGx8r' } ] },
];
