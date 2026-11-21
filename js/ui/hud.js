// hud.js — 屏幕四边的仪表：品牌、当前房间（滚动罗马数字 + 房名）、计数器、进度刻度、页脚署名（§Pages 5）。
// 刻度按各房间实际占比放置（由 main 传入）；reduced-motion 时数字直接切换。

function makeRoll(values, reduced) {
  const wrap = document.createElement('span');
  wrap.className = 'roll';
  const strip = document.createElement('span');
  strip.className = 'roll-strip';
  for (const v of values) {
    const s = document.createElement('span');
    s.textContent = v;
    strip.appendChild(s);
  }
  wrap.appendChild(strip);
  let idx = 0;
  return {
    el: wrap,
    set(i) {
      if (i === idx) return;
      idx = i;
      strip.style.transform = `translateY(-${i}em)`;
    },
  };
}

const makeDigitRoll = (reduced) => makeRoll(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], reduced);

export function createHud({ works, rooms, reduced }) {
  const root = document.querySelector('header.hud');
  root.querySelector('[data-hud-brand]').textContent = 'Lio';
  root.querySelector('[data-hud-sub]').textContent = '十三帧';
  root.querySelector('[data-hud-collection]').textContent = '鸟 · 荷 · 花 · 暮色与星空，2023–2025';
  root.querySelector('[data-hud-index-btn]').textContent = `索引 (${String(works.length).padStart(2, '0')})`;
  root.querySelector('[data-hud-count-of]').textContent = ` / ${String(works.length).padStart(2, '0')}`;

  const counterTens = makeDigitRoll(reduced);
  const counterOnes = makeDigitRoll(reduced);
  const countLine = root.querySelector('.count-line');
  const countOf = root.querySelector('[data-hud-count-of]');
  countLine.insertBefore(counterTens.el, countOf);
  countLine.insertBefore(counterOnes.el, countOf);

  const roomRoll = makeRoll(rooms.map((r) => r.hall), reduced);
  const rollHost = root.querySelector('[data-hud-room-roll]');
  rollHost.insertBefore(roomRoll.el, rollHost.querySelector('.sep'));
  const roomNameEl = root.querySelector('[data-hud-room-name] .slide-name');

  const nowTitle = root.querySelector('[data-hud-now-title]');
  const nowMaker = root.querySelector('[data-hud-now-maker]');
  const mobileRoom = root.querySelector('[data-hud-mobile-room]');
  const fill = root.querySelector('.track-fill');
  const track = root.querySelector('.track');
  const numsRow = root.querySelector('.track-nums');
  const hint = root.querySelector('.hud-hint');

  const tickEls = [];
  const numEls = [];
  rooms.forEach((room) => {
    const tick = document.createElement('span');
    tick.className = 'track-tick';
    track.appendChild(tick);
    tickEls.push(tick);
    const num = document.createElement('span');
    num.textContent = room.numeral;
    numsRow.appendChild(num);
    numEls.push(num);
  });

  let currentIdx = -1;
  let currentRoomIdx = -1;
  const swapTimers = new WeakMap();

  // 标题/作者行：交叉淡化 + 6px 上滑（0.4s）
  const swapText = (el, text) => {
    if (el.textContent === text) return;
    if (reduced) { el.textContent = text; return; }
    clearTimeout(swapTimers.get(el));
    el.classList.add('swap-out');
    swapTimers.set(el, setTimeout(() => {
      el.textContent = text;
      el.classList.remove('swap-out');
      el.style.transition = 'none';
      el.style.transform = 'translateY(6px)';
      void el.offsetHeight;
      el.style.transition = '';
      el.style.transform = '';
    }, 200));
  };

  return {
    setTicks(fractions) {
      fractions.forEach((f, i) => {
        if (tickEls[i]) tickEls[i].style.left = `${f * 100}%`;
        if (numEls[i]) numEls[i].style.left = `${f * 100}%`;
      });
    },
    setProgress(fraction) {
      fill.style.width = `${Math.max(0, Math.min(1, fraction)) * 100}%`;
    },
    update(idx) {
      if (idx < 0 || idx === currentIdx) return;
      currentIdx = idx;
      const work = works[idx];
      const room = rooms[work.roomIndex];
      counterTens.set(Math.floor(work.index / 10) % 10);
      counterOnes.set(work.index % 10);
      roomRoll.set(work.roomIndex);
      swapText(nowTitle, work.displayTitle);
      swapText(nowMaker, work.makerLine);
      const countStr = `${work.numberLabel} / ${String(works.length).padStart(2, '0')}`;
      if (work.roomIndex !== currentRoomIdx) {
        currentRoomIdx = work.roomIndex;
        swapText(roomNameEl, room.name);
        swapText(mobileRoom, `${room.hall} · ${room.name} — ${countStr}`);
      } else {
        swapText(mobileRoom, `${room.hall} · ${room.name} — ${countStr}`);
      }
    },
    riseIn() {
      const items = root.querySelectorAll('.hud-item');
      items.forEach((el, i) => { el.style.transitionDelay = `${i * 80}ms`; });
      requestAnimationFrame(() => root.classList.add('hud-in'));
    },
    veil(on) { root.classList.toggle('hud-veil', on); },
    hideHint() { hint.classList.add('gone'); },
    setHintTouch(on) {
      hint.textContent = on
        ? '滑动行走 · 轻点照片细看'
        : '滚动或拖拽行走 · 点击照片细看';
    },
  };
}
