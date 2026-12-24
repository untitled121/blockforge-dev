/**
 * 根据 modules.manifest.json 生成全部 Mixly 模块 + block-kits 注册表
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { execSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { BLOCKS_ROOT, BLOCKS_CAR_DIR } from './block-sdk-paths.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(BLOCKS_ROOT, 'modules.manifest.json'), 'utf8'));
const outDir = BLOCKS_CAR_DIR;

for (const m of manifest.modules) {
  if (m.type === 'mixly-package') {
    const pkgRoot = join(BLOCKS_ROOT, m.packageDir, m.mixlyFolder);
    if (!existsSync(pkgRoot)) {
      console.warn('skip (missing)', m.id, '→ run npm run unpack:block-zips');
      continue;
    }
    execSync(`node scripts/gen-mixly-module.mjs ${m.id}`, { cwd: repo, stdio: 'inherit' });
  }
}

const scripts = [];
for (const m of manifest.modules) {
  if (m.type !== 'mixly-package') continue;
  if (!existsSync(join(outDir, 'modules', m.id + '.blocks.js'))) continue;
  scripts.push(`../../blocks/car/modules/${m.id}.blocks.js`);
  scripts.push(`../../blocks/car/modules/${m.id}.generators.js`);
  scripts.push(`../../blocks/car/modules/${m.id}.toolbox.js`);
}

const kitsOut = `/**
 * 自动生成：blocks/modules.manifest.json → npm run gen:block-modules
 */
(function (global) {
  'use strict';
  var manifest = ${JSON.stringify({ kits: manifest.kits, exclusiveGroups: manifest.exclusiveGroups, modules: manifest.modules.map((m) => ({ id: m.id, type: m.type, label: m.label, role: m.role })) }, null, 2)};

  var STORAGE_KEY = 'bf.carBlockKit';

  function getStoredKitId(boardId) {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.boardId === boardId && o.kitId) return o.kitId;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function resolveKit(board) {
    var kits = manifest.kits || [];
    var def = (board && board.defaultBlockKit) || (kits[0] && kits[0].id) || 'competition-2.2';
    var id = (board && board.id && getStoredKitId(board.id)) || def;
    var kit = kits.find(function (k) { return k.id === id; });
    return kit || kits[0];
  }

  function setActiveKit(boardId, kitId) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ boardId: boardId, kitId: kitId }));
    } catch (e) { /* ignore */ }
  }

  function buildModularToolbox(kit) {
    var nodes = [];
    (kit.modules || []).forEach(function (mid) {
      if (mid === 'esp32robot-unified') return;
      var fn = global.BF.mixlyModuleToolbox && global.BF.mixlyModuleToolbox[mid];
      if (fn) nodes = nodes.concat(fn());
    });
    return nodes;
  }

  global.BF = global.BF || {};
  global.BF.CAR_BLOCK_KITS = manifest;
  global.BF.CAR_MODULE_SCRIPTS = ${JSON.stringify(scripts, null, 2)};
  global.BF.resolveCarBlockKit = resolveKit;
  global.BF.setCarBlockKit = setActiveKit;
  global.BF.buildModularToolbox = buildModularToolbox;
})(window);
`;

mkdirSync(join(outDir, 'modules'), { recursive: true });
writeFileSync(join(outDir, 'block-kits.js'), kitsOut, 'utf8');

const modDir = join(outDir, 'modules');
let bundle = '/** 自动生成：所有 Mixly v2 模块（blocks + generators + toolbox）*/\n';
for (const m of manifest.modules) {
  if (m.type !== 'mixly-package') continue;
  for (const sfx of ['.blocks.js', '.generators.js', '.toolbox.js']) {
    const p = join(modDir, m.id + sfx);
    if (existsSync(p)) bundle += '\n' + readFileSync(p, 'utf8') + '\n';
  }
}
writeFileSync(join(modDir, 'bundle.js'), bundle, 'utf8');

console.log('gen:block-modules OK, extension scripts:', scripts.length);