/* آوانشان — دکمه‌های «قرائت» مستقیم فهرست ۱۱۴ سوره را باز کنند */
(function () {
  'use strict';
  function openPanel() {
    if (window.AyPlus && window.AyPlus.open) { window.AyPlus.open(); return true; }
    return false;
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b = t.closest('button, a');
    if (!b) return;
    var txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
    if (!/^شروع قرائت/.test(txt) && txt !== 'قرائت') return;
    if (openPanel()) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
