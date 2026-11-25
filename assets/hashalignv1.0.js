/* 锚点对齐 v1.0（子页面/首页通用）：带 #锚点 打开页面时，上方横滑卡片等内容是异步渲染的，会把目标推下去；
   加载后分几次把目标重新对齐到顶部。用户一旦自己滚动/按键就不再干预。#camp-xxx / #v-xxx 由各自脚本处理。 */
(() => {
  const raw = location.hash.slice(1);
  if (!raw || /^(camp-|v-)/.test(raw)) return;
  let id = raw; try { id = decodeURIComponent(raw); } catch (e) {}
  let moved = false; const mark = () => { moved = true; };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(t => addEventListener(t, mark, { once: true, passive: true }));
  const go = () => {
    if (moved) return; const el = document.getElementById(id); if (!el) return;
    if (Math.abs(el.getBoundingClientRect().top) > 8) el.scrollIntoView({ block: 'start' });
  };
  addEventListener('load', () => { go(); [400, 1200, 2500].forEach(t => setTimeout(go, t)); });
})();
