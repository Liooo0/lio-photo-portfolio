// 验证脚本：3D 走廊（index.html）冒烟。
// 断言 DOM 骨架存在 + content.js 房间映射（Lotus 4 / Birds 2 / Dusk 5 / Miscellany 2 = 13，
// 且全部 title 都能在 gallery.json 里对上）。风格镜像 tests/dom_smoke_test.js。
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? '  ✅' : '  ❌') + ' ' + name + (extra !== undefined ? `  → ${extra}` : ''));
  if (!cond) failures++;
}

(async () => {
  // ---------- 1) index.html DOM 骨架 ----------
  console.log('\n[1] index.html DOM 骨架');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const mustHave = [
    '<div id="stage">', '<div class="vignette">', '<div class="grain">',
    '<header class="hud">',
    '<aside id="index"', '<aside id="about"',
    '<section id="detail"', '<div id="lightbox"', '<div id="loader"',
    '<div id="cursor">', '<section id="fallback"',
    'data-hud-index-btn', 'data-hud-about-btn', 'data-hud-count-of',
    'data-detail-title', 'data-detail-view', 'lb-img',
    'data-loader-title', 'data-loader-count', 'data-loader-fill',
    '<main>', '</main>',
  ];
  for (const needle of mustHave) check(`骨架含 ${needle}`, html.includes(needle));

  // importmap 指向本地 three（运行时零 CDN）
  check('importmap 指向本地 three.module.min.js',
    /"imports"\s*:\s*\{\s*"three"\s*:\s*"\.\/assets\/vendor\/three\.module\.min\.js"/.test(html));
  check('入口是 ./js/main.js（ESM module）', /<script type="module" src="\.\/js\/main\.js"><\/script>/.test(html));
  check('样式表 ./css/styles.css', html.includes('href="./css/styles.css"'));
  check('无外链 CDN script', !/<script[^>]+src="https?:\/\//.test(html));
  check('title 为 Lio · 十三帧', html.includes('<title>Lio · 十三帧</title>'));

  // 中文化文案（二阶段）
  check('loader 标题为十三帧', html.includes('data-loader-title>十三帧<'));
  check('loader 计数为挂装作品', html.includes('挂装作品 000 / 013'));
  check('HUD 索引按钮', html.includes('>索引 (13)<'));
  check('HUD 关于按钮', html.includes('>关于</button>'));
  check('HUD 当前展厅', html.includes('当前展厅'));
  check('HUD 行走提示为中文', html.includes('滚动或拖拽行走 · 点击照片细看'));
  check('细节按钮为查看大图', html.includes('查看大图'));
  check('关闭按钮为关闭 ×', html.includes('>关闭 ×</button>'));
  check('灯箱缩放提示为中文', html.includes('点击缩放'));
  check('页脚署名行中文且保留链接', html.includes('摄影 © Lio') && html.includes('>模板 VibeFather</a>') && html.includes('>Nocturne</a> (@ohmiler)'));
  check('theme-color #0b0a09', html.includes('content="#0b0a09"'));

  // ---------- 2) content.js 房间映射 ----------
  console.log('\n[2] content.js 房间映射');
  const content = await import(path.join(ROOT, 'js', 'content.js'));
  const rooms = content.ROOMS;

  check('共 4 个房间', rooms.length === 4, `实际 ${rooms.length}`);
  check('房间顺序 Lotus/Birds/Dusk/Miscellany',
    rooms.map((r) => r.key).join(',') === 'lotus,birds,dusk,miscellany',
    rooms.map((r) => r.key).join(','));
  const counts = rooms.map((r) => r.titles.length);
  check('每室作品数 4/2/5/2', counts.join(',') === '4,2,5,2', counts.join(','));
  const total = counts.reduce((a, b) => a + b, 0);
  check('总数 = 13', total === 13, `实际 ${total}`);
  const allTitles = rooms.flatMap((r) => r.titles);
  check('无重复 title', new Set(allTitles).size === allTitles.length);
  check('罗马数字 I–IV（进度刻度序号）', rooms.map((r) => r.numeral).join(',') === 'I,II,III,IV');
  check('厅号 第一厅–第四厅', rooms.map((r) => r.hall).join(',') === '第一厅,第二厅,第三厅,第四厅');
  check('房间名 荷/飞羽/暮色/小品', rooms.map((r) => r.name).join(',') === '荷,飞羽,暮色,小品');
  check('countWord 中文数词（两/四/五/十三）',
    content.countWord(2) === '两' && content.countWord(4) === '四' && content.countWord(5) === '五' && content.countWord(13) === '十三');

  // 显示标题映射（三阶段）：13 张全覆盖 + 抽样值 + 兜底
  const unmapped = allTitles.filter((t) => content.displayTitle(t) === t);
  check('13 张 title 全部有中文显示名', unmapped.length === 0, unmapped.length ? `未映射 ${unmapped.join(',')}` : '13 张');
  check('抽样：lotus01→荷 · 一', content.displayTitle('lotus01') === '荷 · 一');
  check('抽样：sunset→暮色 · 三', content.displayTitle('sunset') === '暮色 · 三');
  check('抽样：sunrise01→日出', content.displayTitle('sunrise01') === '日出');
  check('未命中映射兜底原样显示', content.displayTitle('unknown-x') === 'unknown-x');

  // ---------- 3) 房间映射 × gallery.json ----------
  console.log('\n[3] 房间映射 × gallery.json');
  const gallery = JSON.parse(fs.readFileSync(path.join(ROOT, 'gallery.json'), 'utf8'));
  const galleryTitles = new Set(gallery.map((g) => g.title));
  const missing = allTitles.filter((t) => !galleryTitles.has(t));
  check('映射的 13 个 title 全部存在于 gallery.json', missing.length === 0 && galleryTitles.size === 13,
    missing.length ? `缺失 ${missing.join(',')}` : `${galleryTitles.size} 张`);

  // 关键作品落到正确的房间（ADAPTATION 第 3 条的精确清单）
  const roomOf = (title) => rooms.find((r) => r.titles.includes(title));
  check('Lotus = lotus01–04', ['lotus01', 'lotus02', 'lotus03', 'lotus04'].every((t) => roomOf(t).key === 'lotus'));
  check('Birds = bird01, bird02', ['bird01', 'bird02'].every((t) => roomOf(t).key === 'birds'));
  check('Dusk = sunset01, sunset02, sunset, sunrise01, star01',
    ['sunset01', 'sunset02', 'sunset', 'sunrise01', 'star01'].every((t) => roomOf(t).key === 'dusk'));
  check('Miscellany = flower, pet', ['flower', 'pet'].every((t) => roomOf(t).key === 'miscellany'));

  // 照片文件真实存在（display 与 full 两路）
  const absent = [];
  for (const g of gallery) {
    for (const key of ['display', 'full']) {
      if (!fs.existsSync(path.join(ROOT, g[key]))) absent.push(g[key]);
    }
  }
  check('13 张 display/full 文件都在磁盘上', absent.length === 0, absent.length ? `缺 ${absent.join(',')}` : '26 个文件');

  // 品牌字符串（ADAPTATION 第 5 条 + 二阶段中文化）
  check('BRAND = Lio', content.BRAND === 'Lio');
  check('EXHIBITION = 十三帧', content.EXHIBITION === '十三帧');
  check('COLLECTION_NOTE 为中文', /鸟 · 荷 · 花/.test(content.COLLECTION_NOTE));
  check('License = © Lio', content.LICENSE_LINE === '© Lio');
  check('保留 VibeFather 署名 URL', content.CREDIT_URL.includes('vibefather.ai/t/3d-photo-gallery'));
  check('保留 Nocturne 灵感 URL', content.NOCTURNE_URL.includes('ohmiler.github.io'));

  console.log(failures === 0 ? '\n全部通过 ✅' : `\n${failures} 项失败 ❌`);
  process.exit(failures === 0 ? 0 : 1);
})().catch((err) => { console.error('❌ 测试崩溃:', err); process.exit(1); });
