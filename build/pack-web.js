#!/usr/bin/env node
/**
 * 把 blockforge 打包成「可直接发布的纯静态站点」到 dist/
 *
 * 为什么需要这一步：
 *   renderer/index.html 在源码里位于 src/renderer/ 下，靠 ../../boards/boards.js 取板卡索引。
 *   静态托管平台要求入口 index.html 在站点根目录，所以必须拍平目录并改写这一条路径。
 *
 * 注意：源文件的换行是 CRLF，做字符串替换一律用正则，不要依赖 '\n' 精确匹配。
 *
 * 用法：node build/pack-web.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const RENDERER = path.join(ROOT, 'src', 'renderer');

/* ---------------- 工具 ---------------- */

function rmrf(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function walk(p, acc = []) {
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    const full = path.join(p, e.name);
    if (e.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

/* ---------------- 1. 复制文件 ---------------- */

rmrf(DIST);
fs.mkdirSync(DIST, { recursive: true });

for (const name of ['styles.css', 'app.js', 'toolbox.js', 'examples.js']) {
  fs.copyFileSync(path.join(RENDERER, name), path.join(DIST, name));
}
for (const dir of ['blocks', 'generators', 'vendor']) {
  copyDir(path.join(RENDERER, dir), path.join(DIST, dir));
}

fs.mkdirSync(path.join(DIST, 'boards'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'boards', 'boards.js'), path.join(DIST, 'boards', 'boards.js'));

/* ---------------- 2. 生成入口页 ---------------- */

let html = fs.readFileSync(path.join(RENDERER, 'index.html'), 'utf8');

// 拍平目录：板卡索引从 ../../boards 改为 boards
html = html.replace(/\.\.\/\.\.\/boards\/boards\.js/g, 'boards/boards.js');

html = html.replace(/<title>[^<]*<\/title>/, '<title>BlockForge 积木工坊 · 在线体验</title>');

// 引入提示条样式（放在 styles.css 之后，才能覆盖 body 的 grid 行模板）
html = html.replace(
  /<link rel="stylesheet" href="styles\.css">/,
  '<link rel="stylesheet" href="styles.css">\r\n  <link rel="stylesheet" href="web-banner.css">'
);

// body 加 web-mode 类：让 grid 从 3 行变 4 行
html = html.replace(/<body([^>]*)>/, (m, attrs) =>
  `<body${attrs.replace(/\bclass="([^"]*)"/, 'class="$1 web-mode"') || ' class="web-mode"'}>`
);

// 提示条必须是 grid 第 1 行，所以插在 body 起始标签之后
const BANNER = `
  <!-- 在线体验版提示：外人第一次打开必须看懂边界在哪 -->
  <div id="webModeBanner" class="web-banner">
    <strong>在线体验版</strong>
    <span>拖积木、看生成代码、载入示例都可用。<b>编译与烧录需下载桌面端</b>——浏览器无法访问串口和本地编译器。</span>
    <button type="button" id="webBannerClose" title="关闭提示" aria-label="关闭">×</button>
  </div>
`;
html = html.replace(/<body([^>]*)>/, (m) => m + '\r\n' + BANNER);

// 关闭逻辑
html = html.replace(
  /<script src="app\.js"><\/script>/,
  `<script src="app.js"></script>
  <script>
    // 在线体验版：提示条可关闭，选择记在本机
    (function () {
      var bar = document.getElementById('webModeBanner');
      var btn = document.getElementById('webBannerClose');
      if (!bar) return;
      try {
        if (localStorage.getItem('bf.banner.closed') === '1') bar.classList.add('is-hidden');
      } catch (e) {}
      if (btn) btn.addEventListener('click', function () {
        bar.classList.add('is-hidden');
        try { localStorage.setItem('bf.banner.closed', '1'); } catch (e) {}
      });
    })();
  </script>`
);

fs.writeFileSync(path.join(DIST, 'index.html'), html, 'utf8');

/* ---------------- 3. 提示条样式 ---------------- */

fs.writeFileSync(
  path.join(DIST, 'web-banner.css'),
  `/* 仅在线体验版使用；桌面端不加载此文件 */

/* 关键：body 原本是 52px / 1fr / 26px 三行 grid，
   多出一个提示条会被挤到隐式行、把布局顶乱，所以整体换四行模板 */
body.web-mode {
  grid-template-rows: auto 52px minmax(0, 1fr) 26px;
}

.web-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 14px;
  background: #0f2f20;
  color: #cdeedb;
  font-size: 12.5px;
  line-height: 1.55;
  border-bottom: 1px solid #1b5a37;
}
.web-banner b { color: #8ff0b9; font-weight: 600; }
.web-banner strong {
  flex: none;
  padding: 2px 9px;
  border-radius: 999px;
  background: #1c7a4b;
  color: #e8fff2;
  font-size: 11.5px;
  letter-spacing: .02em;
}
.web-banner span { flex: 1; min-width: 0; }
.web-banner button {
  flex: none;
  width: 22px; height: 22px;
  padding: 0;
  border: 0; border-radius: 4px;
  background: transparent;
  color: #9fd9ba;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  font-family: inherit;
}
.web-banner button:hover { background: #1b5a37; color: #fff; }
.web-banner.is-hidden { display: none; }
`,
  'utf8'
);

/* ---------------- 4. 托管平台适配文件 ---------------- */

// GitHub Pages 默认跑 Jekyll，会忽略下划线开头的文件；放一个空文件关掉它
fs.writeFileSync(path.join(DIST, '.nojekyll'), '', 'utf8');

// 如果有自己的域名，写进 CNAME，GitHub Pages / 多数平台会自动识别
const DOMAIN_FILE = path.join(ROOT, 'web-domain.txt');
if (fs.existsSync(DOMAIN_FILE)) {
  const domain = fs.readFileSync(DOMAIN_FILE, 'utf8').trim().split(/\r?\n/)[0].trim();
  if (domain) {
    fs.writeFileSync(path.join(DIST, 'CNAME'), domain + '\n', 'utf8');
    console.log('  已写入 CNAME：' + domain);
  }
}

/* ---------------- 5. 报告 ---------------- */

const files = walk(DIST);
const total = files.reduce((n, f) => n + fs.statSync(f).size, 0);
console.log('已生成 dist/');
console.log('  文件数：' + files.length);
console.log('  总体积：' + (total / 1024 / 1024).toFixed(2) + ' MB');
