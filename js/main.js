// main.js — 3D 走廊入口：取数 → WebGL 检测 → 场景/UI 组装 → 渲染循环（纯静态 ESM，importmap 指向本地 three）。

import * as THREE from 'three';
import { ROOMS, CATEGORY_LABELS, MAKER, displayTitle } from './content.js';
import { createRenderer, webglAvailable } from './scene/renderer.js';
import { createCameraRig, damp } from './scene/cameraRig.js';
import { createCorridor } from './scene/corridor.js';
import { createLoader } from './ui/loader.js';
import { createHud } from './ui/hud.js';
import { createPanels } from './ui/panel.js';
import { createDetail } from './ui/detail.js';
import { createLightbox } from './ui/lightbox.js';
import { createCursor } from './ui/cursor.js';
import { buildFallback } from './ui/fallback.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => window.innerWidth < 900;
const isNarrowAspect = () => window.innerWidth / window.innerHeight < 0.8;
const anyOverlay = (ctx) => ctx.detail.isOpen() || ctx.lightbox.isOpen() || ctx.panels.isOpen();

// ---- 数据 ----
function exposureOf(exif) {
  if (!exif) return '';
  const parts = [exif.aperture, exif.shutter, exif.iso ? `ISO ${exif.iso}` : ''];
  if (exif.focal_equiv_mm) parts.push(`${exif.focal_equiv_mm}mm`);
  return parts.filter(Boolean).join(' · ');
}

function buildWorks(data) {
  const byTitle = new Map(data.map((e) => [e.title, e]));
  const works = [];
  const missing = [];
  ROOMS.forEach((room, r) => {
    room.titles.forEach((title, k) => {
      const entry = byTitle.get(title);
      if (!entry) { missing.push(`${room.key}/${title}`); return; }
      const index = works.length;
      const dateShort = entry.exif && entry.exif.taken ? entry.exif.taken.slice(0, 10) : '';
      const label = CATEGORY_LABELS[entry.category] || entry.category;
      works.push({
        index,
        numberLabel: String(index + 1).padStart(2, '0'),
        roomIndex: r,
        inRoomIndex: k,
        roomHall: room.hall,
        roomName: room.name,
        title: entry.title,
        displayTitle: displayTitle(entry.title),
        category: entry.category,
        exif: entry.exif || null,
        dateShort,
        display: `./${entry.display}`,
        full: `./${entry.full}`,
        // 墙字说明：类别 + 拍摄日期（无 EXIF 只留类别）
        caption: dateShort ? `${label} · ${dateShort}` : label,
        makerLine: dateShort ? `${MAKER}, ${dateShort}` : MAKER,
        exposureLine: exposureOf(entry.exif),
      });
    });
  });
  return { works, missing };
}

// ---- 主流程 ----
async function boot() {
  let data = null;
  try {
    const res = await fetch('./gallery.json');
    data = await res.json();
  } catch (err) {
    data = null;
  }

  const works = data ? buildWorks(data).works : [];
  const ctx = { works, reduced, narrow };

  const runFallback = () => {
    const lightbox = createLightbox({ works, reduced, hud: null });
    buildFallback({ works, rooms: ROOMS, lightbox });
  };

  if (!works.length || !webglAvailable()) { runFallback(); return; }

  let kit;
  try {
    kit = createRenderer(document.getElementById('stage'));
  } catch (err) {
    runFallback();
    return;
  }
  const { renderer, scene, camera } = kit;

  // canvas 纹理（馆签/房间标题）绘制前先就绪字体
  try {
    await Promise.all([
      document.fonts.load('italic 400 64px "Cormorant Garamond"'),
      document.fonts.load('italic 500 64px "Cormorant Garamond"'),
      document.fonts.load('400 34px "IBM Plex Mono"'),
    ]);
  } catch (err) { /* 字体缺失时 canvas 用回退字体，不阻塞 */ }

  const loader = createLoader({
    total: works.length, reduced,
    onShutterDone: () => {
      hud.riseIn();
      corridor.startRevealSequence(camera.position.z);
    },
  });

  const settled = new Set();
  const onSettled = (work) => {
    if (settled.has(work.index)) return;
    settled.add(work.index);
    loader.tick();
  };

  let corridor = createCorridor({
    scene, works, rooms: ROOMS,
    textureLoader: new THREE.TextureLoader(),
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    narrow: isNarrowAspect, reduced,
    onWorkLoaded: onSettled, onWorkError: onSettled,
  });

  const hud = createHud({ works, rooms: ROOMS, reduced });
  hud.setTicks(corridor.roomStartFractions);
  hud.setHintTouch('ontouchstart' in window);

  const panels = createPanels({
    works, rooms: ROOMS,
    onDim: (on) => corridor.setDimAll(on ? 0.4 : 1),
  });

  const lightbox = createLightbox({ works, reduced, hud });
  const cursor = createCursor({ reduced });

  const rig = createCameraRig({
    reduced, narrow,
    onTravel: () => hud.hideHint(),
  });

  const detail = createDetail({
    works, rig, camera, getCorridor: () => corridor, lightbox, hud, reduced, narrow,
  });
  lightbox.setBehindDetail(() => detail.isOpen());
  ctx.detail = detail; ctx.lightbox = lightbox; ctx.panels = panels;

  rig.onEnter = () => { if (!anyOverlay(ctx)) detail.open(corridor.currentWorkIndex(camera.position.z)); };
  rig.onIndex = () => { if (detail.isOpen() || lightbox.isOpen()) return; panels.toggle('index'); };
  rig.wheelBlocked = () => detail.isOpen() || lightbox.isOpen();
  rig.overlayOpen = () => anyOverlay(ctx);
  rig.onClick = (e) => {
    if (anyOverlay(ctx)) return;
    const hit = corridor.hover(((e.clientX / window.innerWidth) * 2 - 1), -((e.clientY / window.innerHeight) * 2 - 1), camera);
    if (hit >= 0) detail.open(hit);
  };
  rig.dragBlocked = () => lightbox.isOpen();

  // 相机应用：自由行走（视差 λ3）与飞行插值
  let pdx = 0, pdy = 0;
  let baseFov = camera.fov;
  rig.applyFree = (speed, dt) => {
    if (detail.isOpen()) return;
    pdx = damp(pdx, rig.pointerX, 3, dt);
    pdy = damp(pdy, rig.pointerY, 3, dt);
    camera.position.set(rig.pan + pdx * 0.25, pdy * 0.15, -rig.p);
    camera.rotation.set(pdy * 0.03, -pdx * 0.04, 0);
    if (Math.abs(camera.fov - baseFov) > 0.01) {
      camera.fov = baseFov;
      camera.updateProjectionMatrix();
    }
  };
  const _look = new THREE.Vector3();
  rig.applyPose = (f) => {
    const k = reduced ? 1 : (f.t < 0.5 ? 4 * f.t * f.t * f.t : 1 - Math.pow(-2 * f.t + 2, 3) / 2);
    camera.position.lerpVectors(f.from.pos, f.to.pos, k);
    camera.lookAt(_look.lerpVectors(f.from.look, f.to.look, k));
    camera.fov = f.from.fov + (f.to.fov - f.from.fov) * k + (f.fovKick ? f.fovKick * Math.sin(Math.PI * f.t) : 0);
    camera.updateProjectionMatrix();
  };

  rig.bind(document.getElementById('stage'));

  // HUD 按钮
  document.querySelector('[data-hud-index-btn]').addEventListener('click', () => { if (!detail.isOpen() && !lightbox.isOpen()) panels.toggle('index'); });
  document.querySelector('[data-hud-about-btn]').addEventListener('click', () => { if (!detail.isOpen() && !lightbox.isOpen()) panels.toggle('about'); });

  // Index 行：先走到作品前（短路绕环），到位后开 detail
  panels.onIndexRow = (idx) => {
    panels.close();
    const plane = corridor.planes[idx];
    const m = Math.round((rig.p + plane.baseZ + 4.5) / corridor.L);
    rig.s = -plane.baseZ - 4.5 + m * corridor.L;
    rig.v = 0;
    const t0 = performance.now();
    const iv = setInterval(() => {
      if (Math.abs(rig.p - rig.s) < 0.05 || performance.now() - t0 > 1400) {
        clearInterval(iv);
        detail.open(idx);
      }
    }, 50);
  };

  // Esc 链：lightbox → detail → 面板
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (lightbox.isOpen()) lightbox.close();
    else if (detail.isOpen()) detail.close();
    else if (panels.isOpen()) panels.close();
  });

  // 指针移动记录（悬停 raycast 在循环里做）
  let pointer = { x: 0, y: 0, has: false };
  window.addEventListener('pointermove', (e) => {
    pointer = { x: (e.clientX / window.innerWidth) * 2 - 1, y: -((e.clientY / window.innerHeight) * 2 - 1), has: true };
  });

  // 竖屏边界跨越时重建走廊（x×0.42、面尺寸×0.8）
  let lastNarrowAspect = isNarrowAspect();
  let lastW = window.innerWidth, lastH = window.innerHeight;
  const applyViewport = () => {
    lastW = window.innerWidth; lastH = window.innerHeight;
    kit.setSize();
    baseFov = camera.fov;
    const nowNarrow = isNarrowAspect();
    if (nowNarrow !== lastNarrowAspect) { lastNarrowAspect = nowNarrow; rebuildCorridor(); }
  };
  const rebuildCorridor = () => {
    corridor.planes.forEach((p) => { scene.remove(p.group); p.dispose(); });
    corridor.titles.forEach((t) => {
      scene.remove(t.mesh);
      t.mesh.geometry.dispose();
      t.mesh.material.map.dispose();
      t.mesh.material.dispose();
    });
    scene.remove(corridor.dust.points);
    corridor.dust.dispose();
    corridor = createCorridor({
      scene, works, rooms: ROOMS,
      textureLoader: new THREE.TextureLoader(),
      anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
      narrow: isNarrowAspect, reduced,
      onWorkLoaded: onSettled, onWorkError: onSettled,
    });
    hud.setTicks(corridor.roomStartFractions);
    if (loader.isComplete()) corridor.planes.forEach((p) => { p.uniforms.uReveal.value = 1; });
    detail.corridor = corridor;
  };
  window.addEventListener('resize', applyViewport);

  // 渲染循环（tab 隐藏时暂停；首帧前视口可能尚未就绪，循环里兜底重设）
  let running = !document.hidden;
  document.addEventListener('visibilitychange', () => {
    const next = !document.hidden;
    if (next && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
    else if (!next) running = false;
  });

  let last = performance.now();
  function loop(now) {
    if (!running) return;
    if (window.innerWidth !== lastW || window.innerHeight !== lastH) applyViewport();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const speed = rig.update(dt);
    corridor.update(camera.position.z, dt, now / 1000, speed);
    if (pointer.has && !anyOverlay(ctx)) {
      const hit = corridor.hover(pointer.x, pointer.y, camera);
      cursor.setMode({ photo: hit >= 0 });
      cursor.update(dt);
    } else {
      cursor.setMode({ photo: false });
      cursor.update(dt);
    }
    hud.update(corridor.currentWorkIndex(camera.position.z));
    hud.setProgress((((rig.p % corridor.L) + corridor.L) % corridor.L) / corridor.L);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

boot().catch((err) => {
  // 兜底：初始化抛错时退到目录页，绝不留黑屏
  const fb = document.getElementById('fallback');
  if (fb && fb.hidden) {
    const stage = document.getElementById('stage');
    if (stage) stage.style.display = 'none';
    document.body.classList.add('fallback-on');
    fb.hidden = false;
    fb.innerHTML = '<div class="fb-brand">Lio</div><h1 class="fb-title">十三帧</h1><p class="fb-line">当前浏览器无法打开漫游，以下是目录。</p>';
  }
});
