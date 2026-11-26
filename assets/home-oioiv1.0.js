/* 首页 v1.0（版式对齐 oioi-academy.com）：
   ① 信号条北京时间时钟 + 学院动态滚动标题；② 全部数字从站内数据实时计算；③ HERO 五册“移动探索”；
   ④ 01 胶片式最近更新（只收有明确日期的条目，近 30 天，自动缓流、悬停/按钮暂停、←→ 切换）；
   ⑤ 放映厅预告（复用站内 HLS 视频 omics101）；⑥ 03 天色停顿（按北京时间换景、翻面卡）；⑦ 投屏 / 音乐室 / 进场动画。
   减少动态效果时：不自动滚动、不轮播、无进场动画。 */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const j = u => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);
  const okD = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

  /* ---------- 北京时间 ---------- */
  const bj = () => {
    const p = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return { y: p.year, mo: p.month, d: p.day, h: +p.hour, mi: +p.minute, s: +p.second, date: `${p.year}-${p.month}-${p.day}` };
  };
  const pad = n => String(n).padStart(2, '0');
  const tick = () => {
    const t = bj();
    const dEl = $('#hoDate'), tEl = $('#hoTime'), qn = $('#qpNow');
    if (dEl) { dEl.textContent = `${t.y}.${t.mo}.${t.d}`; dEl.setAttribute('datetime', t.date); }
    if (tEl) tEl.textContent = `${pad(t.h)}:${pad(t.mi)}:${pad(t.s)}`;
    if (qn) qn.textContent = `${pad(t.h)}:${pad(t.mi)}`;
    return t;
  };
  tick(); setInterval(tick, 1000);
  const dayDiff = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);

  /* ---------- 数字 ---------- */
  const setN = (k, v) => { if (v == null || isNaN(v)) return; $$(`.ho [data-n="${k}"]`).forEach(el => { el.textContent = v; }); };
  const lessonItems = () => (Array.isArray(window.AIAI_LESSON_ITEMS) ? window.AIAI_LESSON_ITEMS : null);
  const fillGlobals = () => {
    const L = lessonItems(); if (L) setN('lessons', L.length);
    if (Array.isArray(window.AIAI_MED_HALL)) {
      const live = window.AIAI_MED_HALL.filter(m => m.status === 'live').length;
      setN('med', live); setN('medsoon', window.AIAI_MED_HALL.length - live);
    }
  };

  const ready = fn => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn());
  ready(() => {
    fillGlobals();
    const gamesP = fetch('games/assets/hubv1.0.js').then(r => (r.ok ? r.text() : '')).catch(() => '');
    Promise.all([j('data/projectsv1.0.json?v=1.7'), j('data/campv1.0.json?v=3.0'), j('data/videosv1.0.json?v=1.3'), j('data/voicesv1.1.json?v=1.6.0'), j('data/frontierv1.0.json?v=1.6'), gamesP])
      .then(([pj, camp, vi, vo, fr, gtxt]) => {
        if (pj && pj.projects) { setN('projects', pj.projects.length); setN('live', pj.projects.filter(p => p.live).length); }
        if (pj && pj.toolbox) setN('toolbox', pj.toolbox.length);
        if (camp && camp.lessons) setN('camp', camp.lessons.length);
        if (vi && vi.rows) setN('videos', vi.rows.reduce((n, r) => n + (r.items || []).length, 0));
        if (vo && vo.episodes) setN('voices', vo.episodes.filter(e => e.status === 'published').length);
        if (fr && fr.items) setN('frontier', fr.items.length);
        const m = /ORDER\s*=\s*\[([^\]]*)\]/.exec(gtxt || ''); if (m) setN('games', (m[1].match(/'[^']+'/g) || []).length);
        fillGlobals();
        film(vi);
        buildRecent(fr, vo, vi);
      });
    heroExplore(); quietPause(); misc(); reveal();
  });

  /* ---------- HERO：移动探索五册 ---------- */
  function heroExplore() {
    const hero = $('#top'), fig = $('.ho .hero-books'); if (!hero || !fig) return;
    const books = [$('.vol', fig), $('.lb.v1', fig), $('.lb.v2', fig), $('.lb.v3', fig), $('.lb.v4', fig)];
    const caps = [['L0 会问', '把临床问题说清楚：角色、背景、目标、格式。'], ['L1 会核对', '每个论断找到出处，分清事实、关联与推测。'], ['L2 会搭流程', '把一次好结果变成可复用的技能和工作流。'], ['L3 会做作品', '互动课件、3D 图谱、亲子读物，做成能点开的东西。'], ['L4 会治理', '可审计智能体、可复现科研：让 AI 出错时能被发现。']];
    const segs = $$('#hoSeg button'), n = $('#hoExN'), cap = $('#hoSegCap');
    let cur = -1;
    const set = (i, hot) => {
      i = Math.max(0, Math.min(4, i)); if (i === cur && hot === undefined) return; cur = i;
      segs.forEach((b, k) => b.setAttribute('aria-current', k <= i ? 'true' : 'false'));
      if (n) n.textContent = pad(i + 1);
      if (cap) cap.innerHTML = `<b>${caps[i][0]}</b>${caps[i][1]}`;
      books.forEach((b, k) => b && b.classList.toggle('is-hot', hot === true && k === i));
    };
    set(0, false);
    segs.forEach((b, k) => b.addEventListener('click', () => set(k, true)));
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      let raf = 0;
      hero.addEventListener('pointermove', e => {
        if (raf) return; raf = requestAnimationFrame(() => {
          raf = 0; const r = hero.getBoundingClientRect();
          set(Math.floor(((e.clientX - r.left) / r.width) * 5), true);
        });
      });
      hero.addEventListener('pointerleave', () => books.forEach(b => b && b.classList.remove('is-hot')));
    }
    let sx = null; const stage = $('#hoStage');
    if (stage) {
      stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
      stage.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 36) set(cur + (dx < 0 ? 1 : -1), true); }, { passive: true });
    }
  }

  /* ---------- 01 最近更新（胶片） ---------- */
  function buildRecent(fr, vo, vi) {
    const all = [];
    ((fr && fr.items) || []).forEach(i => { if (okD(i.date) && i.href) all.push({ mod: '前沿观察', date: i.date, title: i.title, sub: i.d || i.kind || '', href: i.href, img: i.img || '' }); });
    (lessonItems() || []).forEach(i => { if (okD(i.date) && i.href) all.push({ mod: '课件馆', date: i.date, title: i.title, sub: i.kind || '', href: i.href, img: i.img || '', ext: !!i.ext || /^https?:/.test(i.href) }); });
    ((vo && vo.episodes) || []).forEach(e => { if (e.status === 'published' && okD(e.verifiedAt) && e.href) all.push({ mod: 'AI VOICES', date: e.verifiedAt, title: (e.speakerZh || e.speaker || '') + ' · ' + (e.title || ''), sub: (e.question && e.question.zh) || '', href: e.href, img: e.thumb || '' }); });
    const base = (vi && vi.base) || 'media/v/';
    ((vi && vi.rows) || []).forEach(r => (r.items || []).forEach(i => { if (okD(i.date)) all.push({ mod: '放映厅', date: i.date, title: i.title, sub: i.sub || '', href: 'watch#v-' + i.id, img: base + i.id + '/poster.webp' }); }));
    const seen = new Set();
    let list = all.map((x, i) => Object.assign(x, { i })).filter(x => (seen.has(x.href) ? false : seen.add(x.href)))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.i - b.i));
    const today = bj().date;
    const in30 = list.filter(x => dayDiff(today, x.date) <= 30 && dayDiff(today, x.date) >= 0);
    const label = in30.length >= 3 ? '近 30 天' : '最近';
    if (in30.length >= 3) list = in30; else list = list.slice(0, 12);
    $$('.ho-dh-l, .ho-cnt').forEach(el => { el.innerHTML = el.innerHTML.replace(/近 30 天|最近/, label); });
    setTxt('#hoCnt', list.length); setTxt('#hoUpdN', list.length); setTxt('#hoUpdT', pad(list.length));
    const track = $('#hoFilm'); if (!track) return;
    if (!list.length) { track.innerHTML = '<p class="ho-film-empty">暂时没有带日期的更新。</p>'; return; }
    const frame = (it, k) => `<a class="ho-fr" href="${esc(it.href)}"${it.ext ? ' target="_blank" rel="noopener"' : ''} data-k="${k}"><span>${pad(k + 1)}A</span><span class="im">${it.img ? `<img src="${esc(it.img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span><span class="d">AIAI 400 · ${esc(it.date.slice(5))}</span><span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${esc(it.title)}</span></a>`;
    const loopable = !RM.matches && list.length > 3;
    track.innerHTML = list.map(frame).join('') + (loopable ? list.map(frame).join('').replace(/<a class="ho-fr"/g, '<a class="ho-fr" aria-hidden="true" tabindex="-1"') : '');
    const frames = $$('.ho-fr', track);
    let act = -1;
    const show = k => {
      k = ((k % list.length) + list.length) % list.length; if (k === act) return; act = k; const it = list[k];
      frames.forEach(f => f.classList.toggle('on', +f.dataset.k === k));
      setTxt('#hoUpdI', pad(k + 1));
      const cap = $('#hoCap'); if (cap) { cap.href = it.href; if (it.ext) { cap.target = '_blank'; cap.rel = 'noopener'; } else { cap.removeAttribute('target'); } }
      setTxt('#hoCapMod', it.mod); setTxt('#hoCapT', it.title); setTxt('#hoCapS', it.sub);
      const d = $('#hoCapD'); if (d) { d.textContent = it.date; d.setAttribute('datetime', it.date); }
      const nw = $('#hoCapNew'); if (nw) nw.hidden = dayDiff(today, it.date) > 3;
    };
    const centerIdx = () => {
      const r = track.getBoundingClientRect(), cx = r.left + r.width / 2; let best = 0, bd = 1e9;
      frames.forEach(f => { const b = f.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - cx); if (d < bd) { bd = d; best = +f.dataset.k; } });
      return best;
    };
    show(0);
    // 学院动态滚动标题
    const tk = $('#hoTick'); let ti = 0;
    const setTick = () => { const it = list[ti % list.length]; if (!tk) return; tk.textContent = `${it.date.slice(5).replace('-', '.')} ${it.title}`; tk.href = it.href; if (it.ext) { tk.target = '_blank'; tk.rel = 'noopener'; } else tk.removeAttribute('target'); };
    setTick();
    if (!RM.matches && tk) setInterval(() => { if (document.hidden) return; tk.classList.add('out'); setTimeout(() => { ti++; setTick(); tk.classList.remove('out'); }, 360); }, 4200);
    // 自动缓流
    let paused = RM.matches, hover = false, pos = track.scrollLeft, last = 0;
    const pb = $('#hoPause');
    const syncBtn = () => { if (pb) { pb.setAttribute('aria-pressed', paused ? 'true' : 'false'); pb.setAttribute('aria-label', paused ? '继续滚动' : '暂停滚动'); pb.textContent = paused ? '▶' : '‖'; } };
    syncBtn();
    if (RM.matches && pb) pb.hidden = true;
    const half = () => track.scrollWidth / 2;
    let vis = true, lastShow = 0;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; })).observe(track);
    const step = t => {
      const dt = last ? Math.min(64, t - last) : 16; last = t;
      if (vis && loopable && !paused && !hover && !document.hidden) {
        pos += dt * 0.028; if (pos >= half()) pos -= half(); track.scrollLeft = pos;
      } else pos = track.scrollLeft;
      if (vis && t - lastShow > 180) { lastShow = t; show(centerIdx()); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    ['pointerenter', 'focusin'].forEach(ev => track.addEventListener(ev, () => { hover = true; }));
    ['pointerleave', 'focusout'].forEach(ev => track.addEventListener(ev, () => { hover = false; pos = track.scrollLeft; }));
    track.addEventListener('touchstart', () => { hover = true; }, { passive: true });
    track.addEventListener('touchend', () => setTimeout(() => { hover = false; pos = track.scrollLeft; }, 2500), { passive: true });
    if (pb) pb.addEventListener('click', () => { paused = !paused; pos = track.scrollLeft; syncBtn(); });
    const jump = dir => {
      const f = frames.find(x => +x.dataset.k === ((act + dir + list.length) % list.length) && x.getAttribute('aria-hidden') !== 'true') || frames[0];
      const r = track.getBoundingClientRect(), b = f.getBoundingClientRect();
      track.scrollTo({ left: track.scrollLeft + (b.left + b.width / 2) - (r.left + r.width / 2), behavior: RM.matches ? 'auto' : 'smooth' });
      if (!paused) { paused = true; syncBtn(); }
    };
    const pv = $('#hoPrev'), nx = $('#hoNext');
    if (pv) pv.addEventListener('click', () => jump(-1));
    if (nx) nx.addEventListener('click', () => jump(1));
  }
  function setTxt(s, v) { const el = $(s); if (el) el.textContent = v; }

  /* ---------- 放映厅预告 ---------- */
  function film(vi) {
    const box = $('#hoPlayer'); if (!box) return;
    const id = box.dataset.id, base = (vi && vi.base) || 'media/v/';
    let it = null; ((vi && vi.rows) || []).forEach(r => (r.items || []).forEach(x => { if (x.id === id) it = x; }));
    if (it) {
      const d = String(it.dur || '').split(':'); if (d.length === 2) setTxt('#hoFilmDur', pad(d[0]) + ':' + d[1]);
      setTxt('#hoFilmSub', `${it.title}：${it.sub}。`);
    }
    const v = $('video', box), big = $('.ho-bigplay', box), pl = $('.ho-pc-play', box), snd = $('.ho-pc-snd', box), fs = $('.ho-pc-fs', box);
    let hls = null, loaded = false;
    const load = () => new Promise(res => {
      if (loaded) return res(); loaded = true;
      const src = base + id + '/index.m3u8'; v.poster = base + id + '/poster.webp';
      if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = src; return res(); }
      const go = () => { if (window.Hls && window.Hls.isSupported()) { hls = new window.Hls({ maxBufferLength: 30 }); hls.loadSource(src); hls.attachMedia(v); } else v.src = src; res(); };
      if (window.Hls) return go();
      const s = document.createElement('script'); s.src = 'assets/hlsv1.5.17.min.js'; s.onload = go; s.onerror = go; document.head.appendChild(s);
    });
    const play = () => load().then(() => {
      box.classList.add('on');
      const m = $('#bgm'); if (m && !m.paused && !v.muted) m.pause();
      v.play().catch(() => {});
    });
    const toggle = () => { if (!loaded || v.paused) play(); else v.pause(); };
    big.addEventListener('click', play); pl.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    v.addEventListener('play', () => { pl.textContent = '‖ 暂停'; pl.setAttribute('aria-label', '暂停'); });
    v.addEventListener('pause', () => { pl.textContent = '▷ 播放'; pl.setAttribute('aria-label', '播放'); });
    snd.addEventListener('click', () => {
      v.muted = !v.muted; snd.setAttribute('aria-pressed', v.muted ? 'false' : 'true'); snd.textContent = v.muted ? '♪ 开启声音' : '♪ 关闭声音';
      if (!v.muted) { const m = $('#bgm'); if (m && !m.paused) m.pause(); if (!loaded || v.paused) play(); }
    });
    fs.addEventListener('click', () => { play(); const el = v.requestFullscreen ? v : box; (el.requestFullscreen || el.webkitRequestFullscreen || v.webkitEnterFullscreen || (() => {})).call(el); });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && !v.paused) v.pause(); }), { threshold: 0.1 }).observe(box);
  }

  /* ---------- 03 天色停顿 ---------- */
  function quietPause() {
    const sec = $('#pause'); if (!sec) return;
    const P = [
      { id: 'dawn', en: 'DAWN', zh: '清晨', from: 5, img: 'qp-dawnv1.0.webp', alt: '清晨的橄榄球场，团子在摆标志桶', line: '先摆好标志桶，再开始今天的训练。', back: '清晨适合想清楚一个问题：今天最想让 AI 帮你核对的，是哪一句话？' },
      { id: 'day', en: 'MIDDAY', zh: '正午', from: 10, img: 'qp-dayv1.0.webp', alt: '正午阳光下，团子抱着橄榄球奔跑', line: '抱着球往前跑，一码一码推进。', back: '午间十分钟：打开一个作品，看它是怎么一步一步做出来的。' },
      { id: 'dusk', en: 'DUSK', zh: '黄昏', from: 16, img: 'qp-duskv1.0.webp', alt: '黄昏时团子坐在场边长椅上看夕阳', line: '坐在场边，复盘今天的每一次进攻。', back: '下班前复盘一下：哪一次 AI 的回答你核对过？哪一次没有？' },
      { id: 'night', en: 'NIGHT', zh: '夜晚', from: 19, img: 'qp-nightv1.0.webp', alt: '星空下团子躺在球场中线上看星星', line: '躺在中场线上看星星，明天还有比赛。', back: '夜深了，屏幕可以先放下。明天的问题，明天再问。' }
    ];
    const of = h => (h >= 19 || h < 5 ? 3 : h >= 16 ? 2 : h >= 10 ? 1 : 0);
    const X = h => (h / 24) * 600, Y0 = 140;
    const arcY = h => (h <= 6 || h >= 18 ? Y0 : Y0 - Math.sin(((h - 6) / 12) * Math.PI) * 118);
    const dots = $('#qpDots'), yard = $('#qpYard');
    if (dots) dots.innerHTML = Array.from({ length: 25 }, (_, k) => k).filter(h => h % 1 === 0).map(h => `<circle cx="${X(h).toFixed(1)}" cy="${arcY(h).toFixed(1)}" r="${h % 6 ? 3 : 4}"/>`).join('');
    if (yard) yard.innerHTML = Array.from({ length: 21 }, (_, k) => `<line x1="${k * 30}" y1="${Y0 - (k % 2 ? 4 : 8)}" x2="${k * 30}" y2="${Y0 + (k % 2 ? 4 : 8)}"/>`).join('');
    const sun = $('#qpSun'), img = $('#qpImg'), flip = $('#qpFlip');
    let cur = -1;
    const show = (i, fromClock) => {
      i = (i + 4) % 4; cur = i; const p = P[i];
      sec.dataset.p = p.id;
      setTxt('#qpEn', p.en); setTxt('#qpZh', p.zh); setTxt('#qpLine', p.line); setTxt('#qpBack', p.back); setTxt('#qpI', pad(i + 1));
      if (img) { img.src = 'assets/homeoioi/' + p.img + '?v=1.0'; img.alt = p.alt + '（AI 生成）'; }
      if (flip) flip.setAttribute('aria-pressed', 'false');
      const t = bj(), h = fromClock ? t.h + t.mi / 60 : [7, 12.5, 17.5, 22][i];
      if (sun) { sun.setAttribute('cx', X(h).toFixed(1)); sun.setAttribute('cy', arcY(h).toFixed(1)); }
    };
    show(of(bj().h), true);
    const pv = $('#qpPrev'), nx = $('#qpNext');
    if (pv) pv.addEventListener('click', () => show(cur - 1));
    if (nx) nx.addEventListener('click', () => show(cur + 1));
    if (flip) flip.addEventListener('click', () => flip.setAttribute('aria-pressed', flip.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'));
    setInterval(() => { const k = of(bj().h); if (k !== cur && !document.hidden) show(k, true); }, 60000);
  }

  /* ---------- 其他 ---------- */
  function misc() {
    const top = $('#hoTop'); if (top) { const th = () => document.documentElement.style.setProperty('--ho-top-h', top.offsetHeight + 'px'); th(); addEventListener('resize', th); }
    const pj = $('#projector'), hp = $('#hoProj');
    if (hp && pj) {
      const sync = () => hp.setAttribute('aria-pressed', document.documentElement.classList.contains('projector') ? 'true' : 'false');
      sync(); hp.addEventListener('click', () => { pj.click(); sync(); });
      pj.addEventListener('click', () => setTimeout(sync, 0));
    }
    const mb = $('#hoMusic');
    if (mb) mb.addEventListener('click', () => { const f = $('.mr-fab'); if (f) { f.click(); const p = $('#mrPanel'); if (p && !p.hidden) setTimeout(() => { const b = $('.mr-play', p); if (b) b.focus(); }, 60); } });
    const openMap = () => { if (/^#site-map$/.test(location.hash)) { const d = $('#site-map-box'); if (d) { d.open = true; d.scrollIntoView(); } } };
    openMap(); addEventListener('hashchange', openMap);
    const beat = $('.ho-beat');
    if (beat && 'IntersectionObserver' in window) new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { beat.classList.add('in'); o.disconnect(); } })).observe(beat);
    else if (beat) beat.classList.add('in');
    // 学习路线卡：球一档一档往前推（码线高度随卡片变化）
    const yd = $('.ho-yard'); if (yd) { const upd = () => yd.style.setProperty('--yh', (yd.clientHeight / 5).toFixed(1) + 'px'); upd(); addEventListener('resize', upd); }
  }
  function reveal() {
    const els = $$('.ho-rv');
    if (!('IntersectionObserver' in window) || RM.matches) { els.forEach(e => e.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    els.forEach(e => io.observe(e));
    setTimeout(() => els.forEach(e => e.classList.add('in')), 2500);
  }
})();
