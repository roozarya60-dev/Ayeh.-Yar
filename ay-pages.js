/* آوانشان — میان‌بر یک‌پارچه: صفحهٔ کودکان و تجوید از همین خانه */
(function () {
  'use strict';
  if (document.getElementById('ayPagesNav')) return;
  var box = document.createElement('div');
  box.id = 'ayPagesNav';
  box.setAttribute('dir', 'rtl');
  box.style.cssText = 'position:fixed;z-index:65;bottom:84px;right:12px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:70%';
  var base = 'display:inline-flex;align-items:center;gap:6px;background:#0f2b28;color:#fff;text-decoration:none;border:0;border-radius:999px;padding:10px 14px;font-family:inherit;font-size:13px;font-weight:600;line-height:1;box-shadow:0 6px 18px rgba(0,0,0,.22)';
  var items = [
    ['./kids.html', '🧒 بخش کودکان'],
    ['./learn.html', '📖 تجوید و تفسیر']
  ];
  items.forEach(function (it) {
    var a = document.createElement('a');
    a.href = it[0];
    a.textContent = it[1];
    a.style.cssText = base;
    box.appendChild(a);
  });
  function mount() {
    if (!document.body) return;
    if (!document.getElementById('ayPagesNav')) document.body.appendChild(box);
  }
  mount();
  try { new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();
