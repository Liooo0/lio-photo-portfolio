// dust.js — 尘埃粒子：600 点，盒 x±6 y±3，z 相对相机 −30..+2（与作品同法包裹），size 0.018，
// Bone 0.35 透明度，depthWrite false；y 按 sin(time×0.2+index)×0.04 起伏；reduced-motion 时静止。

import * as THREE from 'three';
import { THEME } from '../content.js';

const COUNT = 600;
const RANGE = 32; // z 覆盖 −30..+2
const wrapRel = (base, camZ) => (((base - camZ) % RANGE) + RANGE) % RANGE - 30;

export function createDust({ reduced }) {
  const geo = new THREE.BufferGeometry();
  const base = new Float32Array(COUNT * 3); // 基准位置
  const seeds = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    base[i * 3] = (Math.random() * 2 - 1) * 6;
    base[i * 3 + 1] = (Math.random() * 2 - 1) * 3;
    base[i * 3 + 2] = Math.random() * RANGE;
    seeds[i] = Math.random() * Math.PI * 2;
  }
  const positions = new Float32Array(base);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: THEME.bone, size: 0.018, sizeAttenuation: true,
    transparent: true, opacity: 0.35, depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return {
    points,
    update(camZ, time) {
      const arr = geo.attributes.position.array;
      for (let i = 0; i < COUNT; i++) {
        const k = i * 3;
        arr[k] = base[k];
        arr[k + 1] = base[k + 1] + (reduced ? 0 : Math.sin(time * 0.2 + seeds[i]) * 0.04);
        arr[k + 2] = camZ + wrapRel(base[k + 2], camZ);
      }
      geo.attributes.position.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
