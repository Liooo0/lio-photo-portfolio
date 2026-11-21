// cameraRig.js — 惯性行走 + 指针视差 + 相机飞行（规格照抄 prompt.md §Pages 3 / DESIGN.md Motion）。
// damp(a,b,λ,dt) = a + (b − a)·(1 − e^(−λ·dt))；松手动量衰减 e^(−3.5·dt)；reduced-motion 时 λ14 无动量。

export const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));

const WALK_LAMBDA = 5;
const WALK_LAMBDA_REDUCED = 14;
const MOMENTUM_DECAY = 3.5;
const PARALLAX_LAMBDA = 3;
const PAN_CHASE_LAMBDA = 8;
const PAN_RETURN_LAMBDA = 1.5;
const STEP = 3.2;
const AUTO_WALK_DELAY = 6;
const AUTO_WALK_SPEED = 0.25;
const HINT_TRAVEL = 6;

const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createCameraRig({ reduced, narrow, onWalkStart, onTravel }) {
  const rig = {
    s: 0,            // scroll target（正 = 前进）
    p: 0,            // 追随位置
    v: 0,            // 松手动量
    pan: 0, panT: 0, // 拖拽水平平移
    pointerX: 0, pointerY: 0,
    flight: null,    // { from, to, t, dur, fovKick, onDone }
    lastInputAt: performance.now(),
    travelMark: 0,
  };

  const input = () => { rig.lastInputAt = performance.now(); if (onWalkStart) onWalkStart(); };

  // ---- 输入绑定（bind 后由 main 接管 blocked/onClick 等钩子）----
  const onWheel = (e) => {
    if (rig.wheelBlocked && rig.wheelBlocked()) return;
    input();
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 16;
    else if (e.deltaMode === 2) d *= window.innerHeight;
    rig.s += d * 0.01;
  };

  let dragging = false;
  let lastX = 0, lastY = 0, downX = 0, downY = 0;
  let dragSamples = [];
  const dragK = () => (rig.pointerType === 'touch' ? 0.03 : 0.018);

  const onPointerDown = (e) => {
    if (rig.dragBlocked && rig.dragBlocked()) return;
    dragging = true;
    rig.pointerType = e.pointerType || 'mouse';
    lastX = downX = e.clientX;
    lastY = downY = e.clientY;
    dragSamples = [{ t: performance.now(), y: e.clientY }];
    input();
  };

  const onPointerMove = (e) => {
    rig.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    rig.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    if (!dragging) return;
    input();
    rig.s += (e.clientY - lastY) * dragK();
    const panLimit = narrow() ? 0.5 : 1.1;
    rig.panT = Math.max(-panLimit, Math.min(panLimit, rig.panT - (e.clientX - lastX) * 0.003));
    lastX = e.clientX; lastY = e.clientY;
    dragSamples.push({ t: performance.now(), y: e.clientY });
    while (dragSamples.length > 2 && performance.now() - dragSamples[0].t > 100) dragSamples.shift();
  };

  const onPointerUp = (e) => {
    if (!dragging) return;
    dragging = false;
    input();
    const now = performance.now();
    const recent = dragSamples.filter((s) => now - s.t <= 100);
    if (!reduced && recent.length >= 2) {
      const first = recent[0], last = recent[recent.length - 1];
      const dt = (last.t - first.t) / 1000;
      if (dt > 0) rig.v = ((last.y - first.y) / dt) * dragK();
    }
    dragSamples = [];
    // pointerup 计为点击的条件：自 pointerdown 起移动 < 6px
    if (Math.hypot(e.clientX - downX, e.clientY - downY) < 6 && rig.onClick) rig.onClick(e);
  };

  const onKey = (e) => {
    if (rig.keyBlocked && rig.keyBlocked()) return;
    const k = e.key;
    if (k === 'ArrowDown' || k === 'PageDown' || k === 's' || k === 'S') { input(); rig.s += STEP; e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'PageUp' || k === 'w' || k === 'W') { input(); rig.s -= STEP; e.preventDefault(); }
    else if (k === 'Enter' && rig.onEnter) rig.onEnter();
    else if ((k === 'i' || k === 'I') && rig.onIndex) rig.onIndex();
  };

  // ---- 飞行 ----
  rig.flyTo = (fromPose, toPose, { duration = 1.2, fovKick = reduced ? 0 : 8, onDone } = {}) => {
    rig.flight = { from: fromPose, to: toPose, t: 0, dur: reduced ? 0.35 : duration, fovKick, onDone };
  };
  rig.cancelFlight = () => { rig.flight = null; };

  // ---- 每帧更新，返回本帧速度（供 uBend 用）----
  rig.update = (dt) => {
    const idle = performance.now() - rig.lastInputAt > AUTO_WALK_DELAY * 1000;
    if (!reduced && idle && !(rig.overlayOpen && rig.overlayOpen())) rig.s += AUTO_WALK_SPEED * dt;

    if (!reduced) {
      rig.s += rig.v * dt;
      rig.v *= Math.exp(-MOMENTUM_DECAY * dt);
    } else {
      rig.v = 0;
    }
    if (!dragging) rig.panT = damp(rig.panT, 0, PAN_RETURN_LAMBDA, dt);

    const prevP = rig.p;
    rig.p = damp(rig.p, rig.s, reduced ? WALK_LAMBDA_REDUCED : WALK_LAMBDA, dt);
    rig.pan = damp(rig.pan, rig.panT, PAN_CHASE_LAMBDA, dt);
    if (onTravel && rig.p - rig.travelMark >= HINT_TRAVEL) { rig.travelMark = rig.p; onTravel(); }

    const speed = Math.abs(rig.p - prevP) / Math.max(dt, 1e-4);
    if (rig.flight) {
      const f = rig.flight;
      f.t = Math.min(f.t + dt / f.dur, 1);
      if (rig.applyPose) rig.applyPose(f);
      if (f.t >= 1) { const done = f.onDone; rig.flight = null; if (done) done(); }
      return speed;
    }
    if (rig.applyFree) rig.applyFree(speed, dt);
    return speed;
  };

  rig.isDragging = () => dragging;
  rig.bind = (target) => {
    target.addEventListener('wheel', onWheel, { passive: true });
    target.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKey);
  };
  return rig;
}
