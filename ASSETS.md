# ASSETS — 来源与许可

本文件记录 3D 走廊版作品集（index.html）所用第三方资产的来源、版本与许可。

## three.js

| 文件 | 版本 | 来源 | 许可 |
|---|---|---|---|
| `assets/vendor/three.module.min.js` | three.js **r180**（0.180.0，2025） | https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js | **MIT** © 2010-2025 Three.js Authors（文件头含 SPDX-License-Identifier: MIT） |
| `assets/vendor/three.core.min.js` | 同包核心文件（r180 起 `three.module.min.js` 内部相对引用此文件，须一并 vendored） | https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.core.min.js | **MIT** © 2010-2025 Three.js Authors |

本地 vendored，经 importmap 指向本地 `three.module.min.js`（其内部相对引用同目录 `three.core.min.js`），运行时零 CDN。

## 字体（全部 OFL-1.1，来源 Fontsource / jsDelivr）

| 文件 | 字族 | 字重/样式 | 来源 | 许可 |
|---|---|---|---|---|
| `assets/fonts/cormorant-garamond-latin-400-italic.woff2` | Cormorant Garamond | 400 italic | https://cdn.jsdelivr.net/npm/@fontsource/cormorant-garamond@5/files/cormorant-garamond-latin-400-italic.woff2 | SIL OFL-1.1 |
| `assets/fonts/cormorant-garamond-latin-500-italic.woff2` | Cormorant Garamond | 500 italic | https://cdn.jsdelivr.net/npm/@fontsource/cormorant-garamond@5/files/cormorant-garamond-latin-500-italic.woff2 | SIL OFL-1.1 |
| `assets/fonts/cormorant-garamond-latin-500-normal.woff2` | Cormorant Garamond | 500 normal | https://cdn.jsdelivr.net/npm/@fontsource/cormorant-garamond@5/files/cormorant-garamond-latin-500-normal.woff2 | SIL OFL-1.1 |
| `assets/fonts/hanken-grotesk-latin-wght-normal.woff2` | Hanken Grotesk Variable | variable（100–900） | https://cdn.jsdelivr.net/npm/@fontsource-variable/hanken-grotesk@5/files/hanken-grotesk-latin-wght-normal.woff2 | SIL OFL-1.1 |
| `assets/fonts/ibm-plex-mono-latin-400-normal.woff2` | IBM Plex Mono | 400 normal | https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-mono@5/files/ibm-plex-mono-latin-400-normal.woff2 | SIL OFL-1.1 |
| `assets/fonts/ibm-plex-mono-latin-500-normal.woff2` | IBM Plex Mono | 500 normal | https://cdn.jsdelivr.net/npm/@fontsource/ibm-plex-mono@5/files/ibm-plex-mono-latin-500-normal.woff2 | SIL OFL-1.1 |

中文文本回退栈：Songti SC / Noto Serif SC / PingFang SC（系统字体，不自托管）。

## 照片

| 路径 | 作者 | 许可 |
|---|---|---|
| `optimized/display/*.webp`（走廊平面与目录页）· `optimized/full/*.webp`（灯箱） | **© Lio**（本人拍摄，2023–2025） | © Lio · 个人作品，未经许可请勿商用 |

清单与拍摄参数见仓库根 `gallery.json`（本页运行时 fetch 该文件）。

## 模板署名（许可要求，禁止删除）

- 模板：**Template by VibeFather** · https://vibefather.ai/t/3d-photo-gallery · CC BY-NC 4.0（非商业使用需 VibeFather Pro 许可）
- 灵感来源：**Inspired by Nocturne — an endless 3D corridor gallery** by @ohmiler · https://ohmiler.github.io/opus-5.5/infinite-gallery/

以上两行保留在 3D 走廊页页脚与 About 面板底部、以及 fallback 目录页页脚。
