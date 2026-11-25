/* 首页 THE ACADEMY 入口卡 v1.0：卡片上的数字全部从站内数据实时计算（HTML 里的数字只是加载前的兜底，与构建时数据一致）
   projects / concepts / library / camp 由 home-v3v1.0.js 填；这里补 lessons、med、videos、voices、frontier。 */
(() => {
  const set = (k, v) => document.querySelectorAll(`.hub [data-n="${k}"]`).forEach(el => {
    const small = el.querySelector('small');
    el.textContent = v; if (small) el.appendChild(small);
  });
  const j = u => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);
  if (Array.isArray(window.AIAI_LESSON_ITEMS)) set('lessons', window.AIAI_LESSON_ITEMS.length);
  if (Array.isArray(window.AIAI_MED_HALL)) {
    const live = window.AIAI_MED_HALL.filter(m => m.status === 'live').length;
    set('med', live); set('medsoon', window.AIAI_MED_HALL.length - live);
  }
  Promise.all([j('data/videosv1.0.json?v=1.3'), j('data/voicesv1.1.json?v=1.6.0'), j('data/frontierv1.0.json?v=1.6'), j('data/projectsv1.0.json?v=1.7')]).then(([vi, vo, fr, pj]) => {
    if (vi && vi.rows) set('videos', vi.rows.reduce((n, r) => n + (r.items || []).length, 0));
    if (vo && vo.episodes) set('voices', vo.episodes.filter(e => e.status === 'published').length);
    if (fr && fr.items) set('frontier', fr.items.length);
    if (pj && pj.projects) set('live', pj.projects.filter(p => p.live).length);
  });
})();
