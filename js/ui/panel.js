// panel.js — Index 与 About 侧面板（§Pages 6/7）：同壳同行为，同时只开一个；
// 打开时画布变暗（uDim 0.4）；行 hover 右移 6px + 序号变 Albumen。

import { VISIT_LINE, LICENSE_LINE, CREDIT_URL, NOCTURNE_URL, ABOUT_P1, ABOUT_P2 } from '../content.js';

function trapTab(panel, e) {
  if (e.key !== 'Tab') return;
  const focusables = panel.querySelectorAll('button, a, [tabindex]');
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
  else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
}

export function createPanels({ works, rooms, onDim }) {
  const indexPanel = document.getElementById('index');
  const aboutPanel = document.getElementById('about');
  const groupsHost = indexPanel.querySelector('[data-index-groups]');

  // Index：按 4 房分组
  rooms.forEach((room, r) => {
    const group = document.createElement('div');
    group.className = 'panel-group';
    const h = document.createElement('h3');
    h.textContent = `${room.hall} · ${room.name}`;
    group.appendChild(h);
    works.filter((w) => w.roomIndex === r).forEach((work, i) => {
      const row = document.createElement('button');
      row.className = 'panel-row';
      row.style.transitionDelay = `${i * 25}ms`;
      row.setAttribute('aria-label', `${work.numberLabel} ${work.displayTitle}`);
      const num = document.createElement('span');
      num.className = 'num';
      num.textContent = work.numberLabel;
      const ttl = document.createElement('span');
      ttl.className = 'ttl';
      ttl.textContent = work.displayTitle;
      const date = document.createElement('span');
      date.className = 'date';
      date.textContent = work.dateShort || '—';
      row.append(num, ttl, date);
      row.addEventListener('click', () => {
        if (api.onIndexRow) api.onIndexRow(work.index);
      });
      group.appendChild(row);
    });
    groupsHost.appendChild(group);
  });

  // About：中文正文 + Visit/Write/Keys + 署名
  const aboutBody = aboutPanel.querySelector('[data-about-body]');
  aboutBody.innerHTML = `
    <p class="panel-p">${ABOUT_P1}</p>
    <p class="panel-p dim">${ABOUT_P2}</p>
    <div class="panel-rule"></div>
    <dl class="panel-dl">
      <div><dt>漫游</dt><dd>${VISIT_LINE}</dd></div>
      <div><dt>联络</dt><dd><a href="mailto:liooo201214&#64;gmail&#46;com" rel="nofollow">liooo201214&#64;gmail&#46;com</a></dd></div>
      <div><dt>键位</dt><dd>↑ ↓ 行走 · Enter 细看 · I 索引 · Esc 关闭</dd></div>
    </dl>
    <div class="panel-foot">
      摄影 ${LICENSE_LINE} · <a href="${CREDIT_URL}" target="_blank" rel="noopener noreferrer">模板 VibeFather</a><br>
      灵感 <a href="${NOCTURNE_URL}" target="_blank" rel="noopener noreferrer">Nocturne</a> (@ohmiler)
    </div>`;

  let openName = null;
  const panels = { index: indexPanel, about: aboutPanel };

  const api = {
    onIndexRow: null,
    open(name) {
      if (openName === name) return;
      Object.values(panels).forEach((p) => p.classList.remove('open'));
      openName = name;
      if (name) {
        panels[name].classList.add('open');
        onDim(true);
        const closeBtn = panels[name].querySelector('.panel-close');
        if (closeBtn) setTimeout(() => closeBtn.focus(), 560);
      } else {
        onDim(false);
      }
    },
    close() { api.open(null); },
    toggle(name) { api.open(openName === name ? null : name); },
    isOpen: () => openName !== null,
    name: () => openName,
  };

  [indexPanel, aboutPanel].forEach((panel) => {
    panel.querySelector('.panel-close').addEventListener('click', () => api.close());
    panel.addEventListener('keydown', (e) => trapTab(panel, e));
  });

  return api;
}
