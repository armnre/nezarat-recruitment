/* نگهبان راه‌اندازی: اگر برنامه پس از چند ثانیه بالا نیامد (فایل قدیمی کش‌شده یا قطعی شبکه)، یک بار صفحه را با دور زدن کش تازه می‌کند. */
(function () {
  var KEY = 'boot-reloaded';
  function booted() { var r = document.getElementById('root'); return r && r.getAttribute('data-booted') === '1'; }
  function reload() {
    if (booted()) return;
    var last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 60000) return;
    sessionStorage.setItem(KEY, String(Date.now()));
    var u = new URL(location.href); u.searchParams.set('_r', String(Date.now()));
    location.replace(u.toString());
  }
  window.addEventListener('error', function (e) {
    var t = e && e.target;
    if (t && (t.tagName === 'SCRIPT' || t.tagName === 'LINK') && !booted()) reload();
  }, true);
  setTimeout(reload, 9000);
  // بازگشت از کش برگشت/جلو (bfcache) گاهی صفحهٔ خالی نشان می‌دهد
  window.addEventListener('pageshow', function (e) { if (e.persisted && !booted()) location.reload(); });
})();
