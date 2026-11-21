// fallback.js — WebGL 不可用或场景初始化抛错时的目录页（§Pages 11）：
// 标题区 + 四室图录（display 路径、懒加载、入视口淡入），点击图开 lightbox（full 路径）。

import { BRAND, EXHIBITION, COLLECTION_NOTE, LICENSE_LINE, CREDIT_URL, NOCTURNE_URL } from '../content.js';

export function buildFallback({ works, rooms, lightbox }) {
  const root = document.getElementById('fallback');
  root.hidden = false;
  document.body.classList.add('fallback-on');
  document.body.classList.remove('cursor-hidden'); // 目录页用原生光标
  const customCursor = document.getElementById('cursor');
  if (customCursor) customCursor.remove();
  const stage = document.getElementById('stage');
  if (stage) stage.style.display = 'none';

  root.innerHTML = `
    <div class="fb-brand">${BRAND}</div>
    <h1 class="fb-title">${EXHIBITION}</h1>
    <div class="fb-note">${COLLECTION_NOTE}</div>
    <p class="fb-line">当前浏览器无法打开漫游，以下是目录。</p>
  `;

  rooms.forEach((room, r) => {
    const section = document.createElement('div');
    section.className = 'fb-room';
    const h2 = document.createElement('h2');
    h2.textContent = `${room.hall} · ${room.name}`;
    section.appendChild(h2);
    const grid = document.createElement('div');
    grid.className = 'fb-grid';
    works.filter((w) => w.roomIndex === r).forEach((work) => {
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.src = work.display;
      img.alt = work.displayTitle;
      img.loading = 'lazy';
      img.addEventListener('click', () => lightbox.open(work.index));
      const cap = document.createElement('figcaption');
      cap.innerHTML = `
        <div class="f-num">${work.numberLabel}</div>
        <div class="f-title">${work.displayTitle}</div>
        <div class="f-maker">${work.makerLine}</div>
        <div class="f-lic">摄影 ${LICENSE_LINE}</div>
      `;
      fig.append(img, cap);
      grid.appendChild(fig);
    });
    section.appendChild(grid);
    root.appendChild(section);
  });

  const foot = document.createElement('div');
  foot.className = 'fb-foot';
  foot.innerHTML = `
    摄影 ${LICENSE_LINE} · <a href="${CREDIT_URL}" target="_blank" rel="noopener noreferrer">模板 VibeFather</a><br>
    灵感 <a href="${NOCTURNE_URL}" target="_blank" rel="noopener noreferrer">Nocturne</a> (@ohmiler)
  `;
  root.appendChild(foot);

  // 入视口淡入 12px（reduced-motion 由 CSS 关闭）
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('seen');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  root.querySelectorAll('figure').forEach((fig) => io.observe(fig));
}
