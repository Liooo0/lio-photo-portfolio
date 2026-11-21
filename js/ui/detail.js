// detail.js — 细节视图（§Pages 8）：相机 1.2s 飞到作品正前（FOV kick +8°）、其他作品 0.6s 变暗至 12%、
// 8vh 上下黑边在飞行 65% 时进入、标题逐词上升；←/→ 0.9s 换作；滚轮下行 >120px 或 Close 回飞 1.0s。
// reduced-motion：不飞行，相机直接切到取景位（叠加层 0.35s 交叉淡化）。

import * as THREE from 'three';
import { MAKER, LICENSE_LINE } from '../content.js';

const FLIGHT_MS = 1200;
const SWAP_FLIGHT_MS = 900;
const BACK_FLIGHT_MS = 1000;
const NUMERALS = ['I', 'II', 'III', 'IV'];

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createDetail({ works, rig, camera, getCorridor, lightbox, hud, reduced, narrow }) {
  const root = document.getElementById('detail');
  const col = root.querySelector('[data-detail-col]');
  const kicker = root.querySelector('[data-detail-kicker]');
  const titleEl = root.querySelector('[data-detail-title]');
  const makerEl = root.querySelector('[data-detail-maker]');
  const capEl = root.querySelector('[data-detail-cap]');
  const dl = root.querySelector('[data-detail-dl]');
  const viewBtn = root.querySelector('[data-detail-view]');
  const closeBtn = root.querySelector('[data-detail-close]');
  const prevBtn = root.querySelector('[data-detail-prev]');
  const nextBtn = root.querySelector('[data-detail-next]');

  let current = -1;
  let savedPose = null;
  let wheelSum = 0;
  let openState = false;

  // ---- 文本 ----
  function fillText(idx) {
    const work = works[idx];
    kicker.textContent = `${work.roomHall} · ${work.roomName} · ${work.numberLabel} / ${String(works.length).padStart(2, '0')}`;
    titleEl.innerHTML = '';
    work.displayTitle.split(/\s+/).forEach((word, i) => {
      const mask = document.createElement('span');
      mask.className = 'mask';
      const w = document.createElement('span');
      w.className = 'w';
      w.textContent = word;
      w.style.transitionDelay = `${i * 60}ms`;
      mask.appendChild(w);
      titleEl.appendChild(mask);
      titleEl.appendChild(document.createTextNode(' '));
    });
    makerEl.textContent = MAKER;
    capEl.textContent = work.caption;
    dl.innerHTML = '';
    const rows = [
      ['日期', work.dateShort],
      ['机身', work.exif && work.exif.camera],
      ['镜头', work.exif && work.exif.lens],
      ['曝光', work.exposureLine],
      ['授权', `${LICENSE_LINE}`],
    ];
    rows.forEach(([k, v]) => {
      if (!v) return;
      const div = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = k;
      dd.textContent = v;
      div.append(dt, dd);
      dl.appendChild(div);
    });
    viewBtn.setAttribute('aria-label', `查看大图：${work.displayTitle}`);
  }

  // ---- 相机 ----
  // 取景位：沿作品法线后退 2.2×max(h/1.7, w/2.3)（窄屏 ×1.5），看向中心左移 0.6（桌面）/下移 0.45（窄屏）
  function framedPose(idx) {
    const plane = getCorridor().planes[idx];
    const { w, h } = plane.size;
    const center = plane.group.position.clone();
    const normal = new THREE.Vector3(0, 0, 1).applyEuler(plane.group.rotation);
    const dist = 2.2 * Math.max(h / 1.7, w / 2.3) * (narrow() ? 1.5 : 1);
    const pos = center.clone().add(normal.multiplyScalar(dist));
    const look = center.clone();
    if (narrow()) {
      look.y -= 0.45;
    } else {
      const dir = center.clone().sub(pos).normalize();
      const left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), dir).normalize();
      look.add(left.multiplyScalar(0.6));
    }
    return { pos, look, fov: camera.aspect < 0.8 ? 55 : 45 };
  }

  function currentPose() {
    const backward = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 2);
    const look = camera.position.clone().add(backward.multiplyScalar(-4));
    return { pos: camera.position.clone(), look, fov: camera.fov };
  }

  function fly(to, ms, onDone) {
    rig.flyTo(currentPose(), to, { duration: ms / 1000, fovKick: reduced ? 0 : 8, onDone });
  }

  // ---- 交互 ----
  const onWheel = (e) => {
    if (!openState || lightbox.isOpen()) return;
    wheelSum += e.deltaY;
    if (wheelSum > 120) { wheelSum = 0; close(); }
  };
  window.addEventListener('wheel', onWheel, { passive: true });

  let downX = 0, downY = 0, tracking = false;
  root.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; tracking = true; });
  window.addEventListener('pointerup', (e) => {
    if (!tracking) { return; }
    tracking = false;
    if (!openState || lightbox.isOpen()) return;
    const dx = e.clientX - downX;
    const dy = e.clientY - downY;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? step(1) : step(-1));
  });

  const onKey = (e) => {
    if (!openState || lightbox.isOpen()) return;
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
  };
  window.addEventListener('keydown', onKey);

  const trapTab = (e) => {
    if (e.key !== 'Tab' || !openState) return;
    const focusables = root.querySelectorAll('button, a, [tabindex]');
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  };
  root.addEventListener('keydown', trapTab);

  viewBtn.addEventListener('click', () => { if (current >= 0) lightbox.open(current); });
  closeBtn.addEventListener('click', () => close());
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));

  function step(dir) {
    if (current < 0) return;
    const nextIdx = (current + dir + works.length) % works.length;
    current = nextIdx;
    getCorridor().setDimAll(0.12, nextIdx);
    col.classList.add('fade');
    const swapDelay = reduced ? 0 : 300;
    setTimeout(() => {
      fillText(nextIdx);
      // 换作时不重播逐词上升
      titleEl.querySelectorAll('.w').forEach((w) => {
        w.style.transition = 'none';
        w.style.transform = 'translateY(0)';
        w.style.transitionDelay = '0ms';
      });
      requestAnimationFrame(() => col.classList.remove('fade'));
    }, swapDelay);
    fly(framedPose(nextIdx), reduced ? 350 : SWAP_FLIGHT_MS);
  }

  function open(idx) {
    if (openState) return;
    openState = true;
    current = idx;
    wheelSum = 0;
    // 冻结行走：清动量、目标对齐当前位置，回飞后相机与快照一致
    rig.v = 0;
    rig.s = rig.p;
    savedPose = currentPose();
    fillText(idx);
    root.classList.add('open');
    if (!reduced) root.classList.add('flighting'); // 黑边延迟到飞行 65% ≈ 0.78s
    getCorridor().setDetailOpen(true);
    getCorridor().setDimAll(0.12, idx);
    hud.veil(true);
    fly(framedPose(idx), reduced ? 350 : FLIGHT_MS, () => root.classList.remove('flighting'));
    setTimeout(() => viewBtn.focus(), reduced ? 100 : 700);
  }

  function close() {
    if (!openState) return;
    openState = false;
    root.classList.remove('open', 'flighting');
    // 关闭即恢复：房间标题、亮度、HUD 立即回来（叠加层 0.3s 淡出，相机 1.0s 回飞）
    getCorridor().setDetailOpen(false);
    getCorridor().setDimAll(1);
    hud.veil(false);
    if (savedPose) fly(savedPose, reduced ? 350 : BACK_FLIGHT_MS);
    current = -1;
  }

  return { open, close, step, isOpen: () => openState, current: () => current };
}
