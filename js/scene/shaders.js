// shaders.js — 照片平面着色器（速度弯曲 + 指针悬停 + 距离雾）。
// 规格值照抄 prompt.md §Pages 3：uBend 弯曲、uFogNear 6、uFogFar 34、alpha = uReveal。

export const WORK_VERTEX = /* glsl */ `
uniform float uBend;
uniform float uWidth;
varying vec2 vUv;
varying float vDepth;
void main() {
  vUv = uv;
  vec3 p = position;
  p.z += sin(uv.x * 3.14159265) * uBend * uWidth * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const WORK_FRAGMENT = /* glsl */ `
uniform sampler2D uTex;
uniform float uReveal;
uniform float uDim;
uniform float uHover;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vUv;
varying float vDepth;
void main() {
  vec4 tex = texture2D(uTex, vUv);
  vec3 col = tex.rgb * uDim * (1.0 + uHover * 0.08);
  float fog = smoothstep(uFogNear, uFogFar, vDepth);
  col = mix(col, uFogColor, fog);
  gl_FragColor = vec4(col, uReveal);
}
`;
