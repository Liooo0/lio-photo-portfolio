// corridor.js — 走廊布局与包裹（ADAPTATION 第 4 条：几何全部按数据计算，不硬编码 24/6/100.8）。
// 房间长度 = 标题区 7 + 作品数 × 3.2；loop L = Σ 房间长度；包裹 rel = ((baseZ − camZ − 4) mod L + L) mod L − L + 4。

import * as THREE from 'three';
import { createWorkPlane } from './workPlane.js';
import { createRoomTitle } from './roomTitle.js';
import { createDust } from './dust.js';

export const SPACING = 3.2;
export const TITLE_ZONE = 7;

// 每室第 k 件的错落（按序号取模复用），窄屏 x×0.42
const X_OFFSETS = [-1.6, 1.45, -1.35, 1.7, -1.5, 1.4];
const Y_OFFSETS = [0.12, -0.18, 0.22, -0.08, 0.05, -0.2];

export const wrapRel = (baseZ, camZ, L) => (((baseZ - camZ - 4) % L) + L) % L - L + 4;

export function computeLayout(rooms) {
  const lengths = rooms.map((r) => TITLE_ZONE + r.titles.length * SPACING);
  const starts = [];
  let acc = 0;
  for (const len of lengths) { starts.push(acc); acc += len; }
  return { lengths, starts, loop: acc };
}

export function createCorridor({ scene, works, rooms, textureLoader, anisotropy, narrow, reduced, onWorkLoaded, onWorkError }) {
  const layout = computeLayout(rooms);
  const L = layout.loop;
  const planes = [];
  const titles = [];

  works.forEach((work) => {
    const roomIdx = work.roomIndex;
    const k = work.inRoomIndex;
    const baseZ = -(layout.starts[roomIdx] + TITLE_ZONE + k * SPACING);
    const narrowMul = narrow() ? 0.42 : 1;
    const x = X_OFFSETS[k % X_OFFSETS.length] * narrowMul;
    const y = Y_OFFSETS[k % Y_OFFSETS.length];
    const plane = createWorkPlane({ work, textureLoader, anisotropy, narrow, onLoaded: onWorkLoaded, onError: onWorkError });
    plane.baseZ = baseZ;
    plane.baseY = y;
    plane.group.position.set(x, y, baseZ);
    plane.group.rotation.y = -Math.sign(x) * 0.12;
    plane.roomIndex = roomIdx;
    scene.add(plane.group);
    planes.push(plane);
  });

  rooms.forEach((room, r) => {
    const title = createRoomTitle({
      room, count: room.titles.length,
      baseZ: -(layout.starts[r] + 3),
      narrow,
    });
    scene.add(title.mesh);
    titles.push(title);
  });

  const dust = createDust({ reduced });
  scene.add(dust.points);

  // ---- 状态 ----
  let dimTarget = 1;
  let dimExcept = -1;
  let hoverIdx = -1;
  let detailOpen = false;
  const raycaster = new THREE.Raycaster();

  return {
    L, layout, planes, titles, dust,
    roomStartFractions: layout.starts.map((s) => s / L),

    update(camZ, dt, time, speed) {
      const now = performance.now();
      for (const plane of planes) {
        const rel = wrapRel(plane.baseZ, camZ, L);
        plane.group.position.z = camZ + rel;
        if (plane.reveal.playing) plane.updateReveal(now);
        plane.updateHover(dt);
        plane.setBend(speed, dt);
        const target = dimExcept >= 0 && plane.work.index === dimExcept ? 1 : dimTarget;
        const u = plane.uniforms.uDim;
        u.value += (target - u.value) * Math.min(1, dt * 5);
      }
      for (const title of titles) {
        const rel = wrapRel(title.baseZ, camZ, L);
        title.update(rel, camZ, detailOpen);
      }
      dust.update(camZ, time);
    },

    // 指针悬停：只对照片面做 raycast（§Pages 3）
    hover(px, py, camera) {
      const candidates = planes.filter((p) => p.photo);
      if (!candidates.length) { this.clearHover(); return -1; }
      raycaster.setFromCamera(new THREE.Vector2(px, py), camera);
      const hits = raycaster.intersectObjects(candidates.map((p) => p.photo), false);
      let idx = -1;
      if (hits.length) idx = planes.findIndex((p) => p.photo === hits[0].object);
      if (idx !== hoverIdx) {
        planes.forEach((p, i) => p.setHover(i === idx));
        hoverIdx = idx;
      }
      return idx;
    },
    clearHover() {
      planes.forEach((p) => p.setHover(false));
      hoverIdx = -1;
    },

    // 当前作品：渲染 z 最接近 camZ − 4（即 rel 最接近 −4）
    currentWorkIndex(camZ) {
      let best = -1, bestD = Infinity;
      for (const plane of planes) {
        const rel = wrapRel(plane.baseZ, camZ, L);
        const d = Math.abs(rel + 4);
        if (d < bestD) { bestD = d; best = plane.work.index; }
      }
      return best;
    },

    // 入场：最近的先揭示，0.8s，间隔 90ms
    startRevealSequence(camZ) {
      const ordered = [...planes].sort((a, b) => {
        const ra = Math.abs(wrapRel(a.baseZ, camZ, L) + 4);
        const rb = Math.abs(wrapRel(b.baseZ, camZ, L) + 4);
        return ra - rb;
      });
      ordered.forEach((p, i) => p.startReveal(i * 90, 800));
    },

    // 全局变暗：detail 0.12（0.6s），Index/About 面板 0.4，关闭恢复 1
    setDimAll(v, exceptIndex = -1) {
      dimTarget = v;
      dimExcept = exceptIndex;
    },
    setDetailOpen(open) { detailOpen = open; },
  };
}
