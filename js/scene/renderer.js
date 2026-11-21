// renderer.js — WebGLRenderer + scene + camera（规格照抄 prompt.md §Pages 3）。

import * as THREE from 'three';
import { THEME } from '../content.js';

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (err) {
    return false;
  }
}

export function createRenderer(stage) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(new THREE.Color(THEME.void), 1);
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(THEME.void);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 80);
  camera.position.set(0, 0, 0);
  camera.rotation.set(0, 0, 0);

  const setSize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const narrow = w < 900;
    renderer.setPixelRatio(narrow ? Math.min(window.devicePixelRatio, 1.75) : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 55 : 45;
    camera.updateProjectionMatrix();
  };
  setSize();

  return { renderer, scene, camera, setSize };
}
