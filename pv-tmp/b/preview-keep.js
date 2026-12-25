// 只有預覽版才有，不要放進 repo：預覽更新後會重新載入，這裡記住打開的彈窗、頁數和捲動位置，載入後放回原處
(function () {
  var inner = document.currentScript.hasAttribute('data-inner');   // 內頁預覽：交給 preview-start.js 依 #專案-頁碼 打開
  var KEY = inner ? 'umin-preview-inner' : 'umin-preview-site', MAX_AGE = 30 * 60 * 1000;
  var hot = window.claude && window.claude.hot;
  var done = false;
  function slides(m) { return Array.prototype.slice.call(m.querySelectorAll('.slide')); }
  function state() {
    var open = Array.prototype.filter.call(document.querySelectorAll('.modal.is-open'), function (m) { return !m.hidden && !m.classList.contains('modal--confirm'); });
    return {
      at: Date.now(),
      y: document.body.classList.contains('no-scroll') ? -parseFloat(document.body.style.top) || 0 : window.scrollY,
      open: open.map(function (m) {
        var s = m.querySelector('.modal__scroll');
        return { id: m.id, page: slides(m).findIndex(function (x) { return !x.hidden; }) + 1, y: s ? s.scrollTop : 0 };
      })
    };
  }
  function save() { if (done) try { localStorage.setItem(KEY, JSON.stringify(state())); } catch (e) {} }
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); return s && Date.now() - s.at < MAX_AGE ? s : null; } catch (e) { return null; }
  }
  function restore(s) {
    if (inner) {
      var d = s.open[s.open.length - 1];
      if (d && d.page && !location.hash) history.replaceState(null, '', '#' + d.id.slice(2) + '-' + d.page);
      return;
    }
    window.scrollTo(0, s.y || 0);
    s.open.forEach(function (o) {
      var m = document.getElementById(o.id);
      var btn = document.querySelector('.modal.is-open [data-modal="' + o.id + '"], .dash [data-modal="' + o.id + '"], .nav [data-modal="' + o.id + '"]');
      if (!m || !btn) return;
      btn.click();
      m.classList.add('is-open');   // 不等淡入，避免先閃過首頁
      if (m.deck) for (var i = Math.min(o.page, slides(m).length); i > 1; i--) m.deck.key('ArrowRight');
      var box = m.querySelector('.modal__scroll');
      if (box) box.scrollTop = o.y;
    });
    if (s.open.length && document.activeElement) document.activeElement.blur();   // 不要留下焦點外框
  }
  var saved = load();
  if (saved) restore(saved);
  else if (hot && hot.ready) hot.ready(function (d) { if (d && d.open && !document.querySelector('.modal.is-open')) restore(d); });
  if (hot && hot.snapshot) hot.snapshot(state);
  done = true;
  new MutationObserver(save).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  document.addEventListener('scroll', save, { capture: true, passive: true });
  document.addEventListener('visibilitychange', save);
  window.addEventListener('pagehide', save);
  window.setInterval(save, 20000);
})();
