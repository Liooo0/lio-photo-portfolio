// cursor.js — 自定义光标（仅 pointer:fine）：36px 圆环 + 4px Albumen 点 + mono 标签；
// 照片上 72px「细看」，拖拽 44×28「行走」，控件上 20px。环 λ12、点 λ30（§Pages 10）。

import { damp } from '../scene/cameraRig.js';

export function createCursor({ reduced }) {
  const fine = window.matchMedia('(pointer: fine)').matches;
  const root = document.getElementById('cursor');
  if (!fine) {
    root.remove();
    document.body.classList.remove('cursor-hidden');
    return { update() {}, setMode() {} };
  }
  document.body.classList.add('cursor-hidden');

  const ring = root.querySelector('.cursor-ring');
  const dot = root.querySelector('.cursor-dot');
  const label = root.querySelector('.cursor-label');
  let tx = window.innerWidth / 2, ty = window.innerHeight / 2;
  let rx = tx, ry = ty, dx = tx, dy = ty;
  let visible = false;
  let dragging = false;
  let overPhoto = false;
  let overControl = false;

  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!visible) { visible = true; root.classList.add('on'); }
    overControl = Boolean(e.target && e.target.closest && e.target.closest('button, a, .panel, #detail, #lightbox'));
  });
  window.addEventListener('pointerdown', () => { if (overPhoto) dragging = true; });
  window.addEventListener('pointerup', () => { dragging = false; });
  document.documentElement.addEventListener('pointerleave', () => { visible = false; root.classList.remove('on'); });
  document.documentElement.addEventListener('pointerenter', () => { visible = true; root.classList.add('on'); });

  const applyMode = () => {
    root.classList.toggle('look', overPhoto && !dragging && !overControl);
    root.classList.toggle('walk', dragging && !overControl);
    root.classList.toggle('control', overControl);
    label.textContent = dragging ? '行走' : '细看';
  };

  return {
    setMode({ photo = null } = {}) {
      if (photo !== null) overPhoto = photo;
      applyMode();
    },
    update(dt) {
      if (!fine) return;
      if (reduced) { rx = tx; ry = ty; dx = tx; dy = ty; }
      else {
        rx = damp(rx, tx, 12, dt); ry = damp(ry, ty, 12, dt);
        dx = damp(dx, tx, 30, dt); dy = damp(dy, ty, 30, dt);
      }
      ring.style.transform = `translate(${rx}px, ${ry}px)`;
      dot.style.transform = `translate(${dx}px, ${dy}px)`;
    },
  };
}
