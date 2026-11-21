// content.js — 品牌字符串、房间顺序与静态文案（作品数据运行时 fetch('./gallery.json')）。
// 房间分配见 vibefather/3d-photo-gallery/prompt.md「PROJECT ADAPTATION」第 3 条。

export const BRAND = 'Lio';
export const EXHIBITION = '十三帧';
export const COLLECTION_NOTE = '鸟 · 荷 · 花 · 暮色与星空，2023–2025';
export const VISIT_LINE = '持续更新 · 经典画廊与机位地图见 More';
export const LICENSE_LINE = '© Lio';
export const MAKER = 'Lio';

// 署名（CC BY-NC 4.0 许可要求，禁止删除；显示文字已中文化，链接不变）
export const CREDIT_URL = 'https://vibefather.ai/t/3d-photo-gallery';
export const NOCTURNE_URL = 'https://ohmiler.github.io/opus-5.5/infinite-gallery/';

// DESIGN.md 色板（three.js 场景与 DOM 共用同一组值）
export const THEME = {
  void: '#0b0a09',
  soot: '#15130f',
  frame: '#2a241d',
  bone: '#ece4d6',
  ash: '#8f877a',
  hairline: 'rgba(236,228,214,0.14)',
  albumen: '#c99a5b',
  letterbox: '#000000',
};

// gallery.json 的 category → 墙字短标签（博物馆墙字，短句，无感叹号）
export const CATEGORY_LABELS = {
  bird: '鸟',
  lotus: '荷',
  flower: '花',
  pet: '宠物',
  star: '星空',
  sunrise: '日出',
  sunset: '暮色',
};

// 房间行走顺序：荷(4) · 飞羽(2) · 暮色(5) · 小品(2) = 13
// numeral（罗马数字）仅用于进度刻度小序号；hall 为厅号全称
export const ROOMS = [
  { key: 'lotus', numeral: 'I', hall: '第一厅', name: '荷', titles: ['lotus01', 'lotus02', 'lotus03', 'lotus04'] },
  { key: 'birds', numeral: 'II', hall: '第二厅', name: '飞羽', titles: ['bird01', 'bird02'] },
  { key: 'dusk', numeral: 'III', hall: '第三厅', name: '暮色', titles: ['sunset01', 'sunset02', 'sunset', 'sunrise01', 'star01'] },
  { key: 'miscellany', numeral: 'IV', hall: '第四厅', name: '小品', titles: ['flower', 'pet'] },
];

const COUNT_WORDS = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三'];

export function countWord(n) {
  return COUNT_WORDS[n] !== undefined ? COUNT_WORDS[n] : String(n);
}

// 作品显示标题（gallery.json 禁改，按 title 字段映射显示名；未命中兜底原样显示）
export const DISPLAY_TITLES = {
  lotus01: '荷 · 一',
  lotus02: '荷 · 二',
  lotus03: '荷 · 三',
  lotus04: '荷 · 四',
  bird01: '飞羽 · 一',
  bird02: '飞羽 · 二',
  sunset01: '暮色 · 一',
  sunset02: '暮色 · 二',
  sunset: '暮色 · 三',
  sunrise01: '日出',
  star01: '星空',
  flower: '花',
  pet: '宠物',
};

export function displayTitle(title) {
  return DISPLAY_TITLES[title] !== undefined ? DISPLAY_TITLES[title] : title;
}

// About 面板正文（仓库既有语言：中文）
export const ABOUT_P1 =
  'Lio 是一间一个人的摄影小档案。《十三帧》把 2023 至 2025 年间的十三张照片挂进一条不会走尽的走廊：向任何一个方向行走，房间都会绕回来。';
export const ABOUT_P2 =
  '照片均为本人拍摄，许可为 © Lio。在任意作品前停留可看拍摄日期、机身、镜头与曝光参数；More 里可以前往经典画廊与机位地图。';
