// roomTitle.js — 房间标题悬浮面（canvas 纹理），规格照抄 prompt.md §Pages 4。
// canvas 文本带 CJK 回退栈（拉丁族无中文字形，中文走系统字体，无需 document.fonts.load 等待）。
// 透明度随 rel z：−22 外为 0 → −12 升至 0.92 → 保持 → −3 到 −0.5 间降回 0；detail 打开时 0.5s 全隐。

import * as THREE from 'three';
import { THEME, countWord } from '../content.js';
import { damp } from './cameraRig.js';

function makeTitleTexture(room, count) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '500 40px "IBM Plex Mono","PingFang SC",monospace';
  ctx.fillStyle = THEME.bone;
  const label = room.hall;
  drawTracked(ctx, label, 1024, 150, 40 * 0.3); // 0.3em 字距：canvas 无 letter-spacing，逐字展开绘制
  ctx.font = 'italic 400 360px "Cormorant Garamond","Songti SC","Noto Serif SC",serif';
  ctx.fillStyle = THEME.bone;
  ctx.fillText(room.name, 1024, 520);
  ctx.font = '400 30px "IBM Plex Mono","PingFang SC",monospace';
  ctx.fillStyle = THEME.ash;
  ctx.fillText(`${countWord(count)}幅作品`, 1024, 690);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function drawTracked(ctx, text, cx, cy, tracking) {
  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1);
  let x = cx - total / 2;
  ctx.textAlign = 'left';
  [...text].forEach((ch, i) => {
    ctx.fillText(ch, x, cy);
    x += widths[i] + tracking;
  });
  ctx.textAlign = 'center';
}

export function createRoomTitle({ room, count, baseZ, narrow }) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 3),
    new THREE.MeshBasicMaterial({ map: makeTitleTexture(room, count), transparent: true, depthWrite: false, opacity: 0 })
  );
  mesh.position.set(0, 0.4, baseZ);
  let opacity = 0;

  return {
    mesh,
    baseZ,
    update(rel, camZ, detailOpen) {
      mesh.position.z = camZ + rel;
      const scale = narrow() ? 0.55 : 1;
      mesh.scale.setScalar(scale);
      let target = 0;
      if (rel <= -22) target = 0;
      else if (rel <= -12) target = ((rel + 22) / 10) * 0.92;
      else if (rel <= -3) target = 0.92;
      else if (rel <= -0.5) target = 0.92 * ((-0.5 - rel) / 2.5);
      else target = 0;
      if (detailOpen) target = 0;
      opacity = damp(opacity, target, 5, 1 / 60);
      mesh.material.opacity = opacity;
    },
  };
}
