/* עמוד פרשה שהפרק שלה מתוזמן בספוטיפיי: הנגן כתוב בעמוד מוסתר עם
 * data-podcast-from (רגע השחרור), ובמקומו מוצג קישור לתוכנית
 * (data-podcast-until). מרגע השחרור מחליפים ביניהם, בלי בנייה מחדש. */
(function () {
  var now = Date.now();
  function due(v) { var t = Date.parse(v || ''); return !isNaN(t) && now >= t; }
  document.querySelectorAll('[data-podcast-from]').forEach(function (n) {
    if (due(n.getAttribute('data-podcast-from'))) n.hidden = false;
  });
  document.querySelectorAll('[data-podcast-until]').forEach(function (n) {
    if (due(n.getAttribute('data-podcast-until'))) n.hidden = true;
  });
})();
