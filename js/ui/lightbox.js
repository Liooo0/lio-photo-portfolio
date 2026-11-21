// lightbox.js — 全图灯箱（§Pages 9）：背景 rgba(0,0,0,0.96)，图 92vw×84vh contain；
// 点击图切换 2× 缩放（以点击点为中心），放大后拖拽平移（钳到边缘）；←/→ 0.25s 交叉换图。

import { MAKER, LICENSE_LINE } from '../content.js';

export function createLightbox({ works, reduced, hud }) {
  const root = document.getElementById('lightbox');
  const img = root.querySelector('.lb-img');
  const cap = root.querySelector('.lb-cap');
  const closeBtn = root.querySelector('.lb-close');
  const prevBtn = root.querySelector('.lb-edge.prev');
  const nextBtn = root.querySelector('.lb-edge.next');
  const hint = root.querySelector('.lb-hint');

  let current = -1;
  let zoomed = false;
  let panX = 0, panY = 0;

  function captionFor(work) {
    const parts = [`${work.numberLabel} — ${work.displayTitle}`, MAKER];
    if (work.dateShort) parts.push(work.dateShort);
    parts.push(LICENSE_LINE);
    return parts.join(' · ');
  }

  function show(idx) {
    current = (idx + works.length) % works.length;
    const work = works[current];
    img.src = work.full;
    img.alt = work.displayTitle;
    cap.textContent = captionFor(work);
    zoomed = false;
    panX = panY = 0;
    applyTransform(false);
  }

  function applyTransform(animate) {
    img.classList.toggle('zoomed', zoomed && animate);
    img.style.transformOrigin = 'center';
    img.style.transform = zoomed ? `translate(${panX}px, ${panY}px) scale(2)` : 'scale(1)';
    img.style.cursor = zoomed ? 'move' : 'zoom-in';
  }

  function clampPan() {
    const rect = img.getBoundingClientRect();
    const baseW = rect.width / (zoomed ? 2 : 1);
    const baseH = rect.height / (zoomed ? 2 : 1);
    const maxX = Math.max(0, (baseW * 2 - window.innerWidth) / 2);
    const maxY = Math.max(0, (baseH * 2 - window.innerHeight) / 2);
    panX = Math.max(-maxX, Math.min(maxX, panX));
    panY = Math.max(-maxY, Math.min(maxY, panY));
  }

  let downX = 0, downY = 0, panning = false, movedFar = false;
  img.addEventListener('pointerdown', (e) => {
    if (!zoomed) return;
    panning = true; movedFar = false;
    downX = e.clientX - panX; downY = e.clientY - panY;
    img.setPointerCapture(e.pointerId);
  });
  img.addEventListener('pointermove', (e) => {
    if (!panning) return;
    panX = e.clientX - downX;
    panY = e.clientY - downY;
    if (Math.hypot(panX, panY) > 8) movedFar = true;
    clampPan();
    applyTransform(false);
  });
  img.addEventListener('pointerup', () => { panning = false; });
  img.addEventListener('click', (e) => {
    if (movedFar) { movedFar = false; return; }
    zoomed = !zoomed;
    if (zoomed) {
      // 以点击点为中心放大
      const rect = img.getBoundingClientRect();
      const ox = ((e.clientX - rect.left) / rect.width) * 100;
      const oy = ((e.clientY - rect.top) / rect.height) * 100;
      img.style.transformOrigin = `${ox}% ${oy}%`;
      panX = panY = 0;
    }
    applyTransform(true);
  });

  const trapTab = (e) => {
    if (e.key !== 'Tab' || !isOpen()) return;
    const focusables = root.querySelectorAll('button, a, [tabindex]');
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  };
  root.addEventListener('keydown', trapTab);

  const onKey = (e) => {
    if (!isOpen()) return;
    if (e.key === 'ArrowRight') { show(current + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { show(current - 1); e.preventDefault(); }
  };
  window.addEventListener('keydown', onKey);

  closeBtn.addEventListener('click', () => close());
  prevBtn.addEventListener('click', () => show(current - 1));
  nextBtn.addEventListener('click', () => show(current + 1));

  function isOpen() { return root.classList.contains('open'); }

  let behindDetail = null; // 由 main 注入：lightbox 关闭时若 detail 仍开着，HUD 保持隐藏

  function open(idx) {
    show(idx);
    if (!isOpen()) root.classList.add('open');
    hud && hud.veil(true);
    hint.textContent = '点击缩放';
    setTimeout(() => closeBtn.focus(), 50);
  }

  function close() {
    root.classList.remove('open');
    if (hud && !(behindDetail && behindDetail())) hud.veil(false);
  }

  return { open, close, isOpen, current: () => current, setBehindDetail: (fn) => { behindDetail = fn; } };
}
