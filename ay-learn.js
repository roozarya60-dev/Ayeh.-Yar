/* آیه‌یار — دکمهٔ «آموزش تجوید و تفسیر» */
(function () {
  'use strict';
  if (location.pathname.indexOf('learn') > -1) return;
  function add() {
    if (document.getElementById('ayLearnFab')) return;
    var a = document.createElement('a');
    a.id = 'ayLearnFab';
    a.href = './learn.html';
    a.textContent = '📖 تجوید و تفسیر';
    a.setAttribute('aria-label', 'آموزش تجوید و تفسیر');
    a.style.cssText = [
      'position:fixed', 'z-index:2147482000', 'inset-inline-start:12px',
      'bottom:calc(14px + env(safe-area-inset-bottom,0px))',
      'display:inline-flex', 'align-items:center', 'gap:6px',
      'background:linear-gradient(160deg,#0f7a63,#0a5750)', 'color:#fff',
      'font:800 .9rem Vazirmatn,Tahoma,sans-serif', 'text-decoration:none',
      'padding:10px 14px', 'border-radius:99px',
      'box-shadow:0 6px 18px rgba(0,0,0,.28)', 'direction:rtl'
    ].join(';');
    document.body.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add);
  else add();
  setTimeout(add, 1500);
})();
