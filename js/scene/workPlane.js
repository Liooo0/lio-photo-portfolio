// workPlane.js — 单件作品：画框面 + 照片面（自定义着色器）+ 馆签 canvas 面。
// 尺寸规则：h=1.7，w=1.7×aspect，w>2.3 时 w=2.3、h=2.3/aspect；竖屏(aspect<0.8) ×0.8（prompt.md §Pages 3）。

import * as THREE from 'three';
import { THEME } from '../content.js';
import { WORK_VERTEX, WORK_FRAGMENT } from './shaders.js';
import { damp } from './cameraRig.js';

const MAX_W = 2.3;
const BASE_H = 1.7;
const LABEL_W = 1.4;

export function photoSize(aspect, narrow) {
  let w = BASE_H * aspect;
  let h = BASE_H;
  if (w > MAX_W) { w = MAX_W; h = MAX_W / aspect; }
  if (narrow) { w *= 0.8; h *= 0.8; }
  return { w, h };
}

// 馆签：1024×128 canvas，mono 34px Ash 序号 + 48px 后 Cormorant italic 52px Bone 短题
// canvas 字体带 CJK 回退栈（拉丁族无中文字形，中文走系统字体）
function makeLabelTexture(work) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'middle';
  ctx.font = '400 34px "IBM Plex Mono","PingFang SC",monospace';
  ctx.fillStyle = THEME.ash;
  ctx.fillText(work.numberLabel, 24, 64);
  const gap = 24 + ctx.measureText(work.numberLabel).width + 48;
  ctx.font = 'italic 400 52px "Cormorant Garamond","Songti SC","Noto Serif SC",serif';
  ctx.fillStyle = THEME.bone;
  let title = work.displayTitle;
  while (ctx.measureText(title).width > 1024 - gap - 24 && title.length > 4) title = title.slice(0, -2) + '…';
  ctx.fillText(title, gap, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createWorkPlane({ work, textureLoader, anisotropy, narrow, onLoaded, onError }) {
  const uniforms = {
    uTex: { value: null },
    uReveal: { value: 0 },
    uDim: { value: 1 },
    uHover: { value: 0 },
    uBend: { value: 0 },
    uWidth: { value: BASE_H },
    uFogColor: { value: new THREE.Color(THEME.void) },
    uFogNear: { value: 6 },
    uFogFar: { value: 34 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: WORK_VERTEX, fragmentShader: WORK_FRAGMENT,
    transparent: true, depthWrite: false,
  });

  const group = new THREE.Group();
  group.visible = false;
  let photo = null;
  let hoverTarget = 0;

  const api = {
    work,
    group,
    photo: null,
    size: { w: 1.7, h: 1.7 },
    uniforms,
    baseZ: 0,
    baseY: 0,
    reveal: { startAt: 0, duration: 800, playing: false },
    setHover(h) { hoverTarget = h ? 1 : 0; },
    setBend(speed, dt) {
      const target = Math.max(-0.35, Math.min(0.35, speed * 0.02));
      uniforms.uBend.value = damp(uniforms.uBend.value, target, 8, dt);
    },
    setDim(v) { uniforms.uDim.value = v; },
    // 入场：uReveal 0→1、y −0.3→0，时长 0.8s
    startReveal(delay, duration) {
      this.reveal = { startAt: performance.now() + delay, duration: duration || 800, playing: true };
    },
    updateReveal(now) {
      if (!this.reveal.playing) return;
      const t = (now - this.reveal.startAt) / this.reveal.duration;
      if (t <= 0) return;
      const k = Math.min(t, 1);
      uniforms.uReveal.value = k;
      group.position.y = this.baseY - 0.3 * (1 - k);
      if (t >= 1) { uniforms.uReveal.value = 1; group.position.y = this.baseY; this.reveal.playing = false; }
    },
    updateHover(dt) {
      uniforms.uHover.value = damp(uniforms.uHover.value, hoverTarget, 8, dt);
      const s = 1 + uniforms.uHover.value * 0.035;
      group.scale.setScalar(damp(group.scale.x, s, 8, dt));
    },
    dispose() {
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (o.material.map) o.material.map.dispose();
          o.material.dispose();
        }
      });
      if (uniforms.uTex.value) uniforms.uTex.value.dispose();
    },
  };

  textureLoader.load(
    work.display,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = anisotropy;
      uniforms.uTex.value = tex;
      const img = tex.image;
      const aspect = img && img.height ? img.width / img.height : 1.5;
      const { w, h } = photoSize(aspect, narrow());
      api.size = { w, h };

      const frame = new THREE.Mesh(
        new THREE.PlaneGeometry(w + 0.08, h + 0.08),
        new THREE.MeshBasicMaterial({ color: THEME.frame })
      );
      frame.position.z = -0.01;
      group.add(frame);

      photo = new THREE.Mesh(new THREE.PlaneGeometry(w, h, narrow() ? 16 : 24, 1), material);
      api.photo = photo;
      uniforms.uWidth.value = w;
      group.add(photo);

      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(LABEL_W, LABEL_W * (128 / 1024)),
        new THREE.MeshBasicMaterial({ map: makeLabelTexture(work), transparent: true, depthWrite: false })
      );
      const frameLeft = -(w + 0.08) / 2;
      const frameBottom = -(h + 0.08) / 2;
      label.position.set(frameLeft + LABEL_W / 2, frameBottom - 0.18 - LABEL_W * (128 / 1024) / 2, 0);
      group.add(label);

      group.position.y = api.baseY;
      group.visible = true;
      if (onLoaded) onLoaded(work);
    },
    undefined,
    () => { if (onError) onError(work); }
  );

  return api;
}
