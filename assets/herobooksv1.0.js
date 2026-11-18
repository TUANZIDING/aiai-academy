/* 首页 HERO 实体书 v1.0：① 第 1 册封面圆贴的作品数与 #stats 同步；② 桌面端鼠标轻微视差（减少动态效果时不启用） */
(() => {
  const fig = document.querySelector('.hero-books');
  if (!fig) return;
  const stats = document.getElementById('stats');
  const sync = () => {
    const bs = stats ? stats.querySelectorAll('li b') : [];
    if (!bs.length) return false;
    fig.querySelectorAll('[data-stat]').forEach(el => {
      const b = bs[+el.dataset.stat]; const n = b && b.firstChild && b.firstChild.nodeValue;
      if (n && /^\s*\d+\s*$/.test(n)) el.textContent = n.trim();
    });
    return true;
  };
  if (!sync() && stats) { const mo = new MutationObserver(() => { if (sync()) mo.disconnect(); }); mo.observe(stats, { childList: true, subtree: true }); }
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const sc = fig.querySelector('.hbk-scene');
  if (sc && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const hero = fig.closest('.hero') || fig; let raf = 0;
    hero.addEventListener('pointermove', e => {
      if (rm.matches || raf) return;
      raf = requestAnimationFrame(() => { raf = 0;
        const r = fig.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * .9)));
        const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * .9)));
        sc.style.setProperty('--px', x.toFixed(3)); sc.style.setProperty('--py', y.toFixed(3));
      });
    });
    hero.addEventListener('pointerleave', () => { sc.style.setProperty('--px', 0); sc.style.setProperty('--py', 0); });
  }
})();
