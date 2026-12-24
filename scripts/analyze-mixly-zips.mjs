/**
 * 分析 firmware/blocks/zips 下 Mixly 扩展 zip（只读，解压到 .zip-inspect）
 */
import {
  readFileSync,
  readdirSync,
  mkdirSync,
  existsSync,
  statSync,
  writeFileSync
} from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { BLOCKS_ROOT } from './block-sdk-paths.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const zipsDir = join(BLOCKS_ROOT, 'zips');
const inspectDir = join(BLOCKS_ROOT, '.zip-inspect');

function listFiles(root, rel = '') {
  const out = [];
  for (const name of readdirSync(join(root, rel))) {
    const p = rel ? join(rel, name) : name;
    const full = join(root, p);
    if (statSync(full).isDirectory()) out.push(...listFiles(root, p));
    else out.push(p.replace(/\\/g, '/'));
  }
  return out;
}

function expandZip(zipPath, dest) {
  mkdirSync(dest, { recursive: true });
  const ps = `Expand-Archive -LiteralPath ${JSON.stringify(zipPath)} -DestinationPath ${JSON.stringify(dest)} -Force`;
  execSync(`powershell -NoProfile -Command ${JSON.stringify(ps)}`, { stdio: 'pipe' });
}

function parseMixlyXml(xml) {
  const cats = [];
  const re = /<category[^>]*id="([^"]*)"[^>]*name="([^"]*)"[^>]*colour="([^"]*)"[^>]*>([\s\S]*?)<\/category>/g;
  let m;
  while ((m = re.exec(xml))) {
    const blocks = [...m[4].matchAll(/type="([^"]+)"/g)].map((x) => x[1]);
    const labels = [...m[4].matchAll(/<label text="([^"]*)"/g)].map((x) => x[1]);
    cats.push({ id: m[1], name: m[2], colour: m[3], blockCount: blocks.length, blocks, labels });
  }
  return cats;
}

function countBlocklyTypes(js) {
  return new Set([...js.matchAll(/Blockly\.Blocks\.(\w+)/g)].map((m) => m[1]));
}

function readJsonMaybe(p) {
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

const report = [];

for (const zipName of readdirSync(zipsDir).filter((n) => n.endsWith('.zip')).sort()) {
  const zipPath = join(zipsDir, zipName);
  const base = zipName.replace(/\.zip$/i, '');
  const dest = join(inspectDir, base);
  if (existsSync(dest)) {
    // refresh
    execSync(`powershell -NoProfile -Command ${JSON.stringify(
      `Remove-Item -LiteralPath ${JSON.stringify(dest)} -Recurse -Force`
    )}`, { stdio: 'pipe' });
  }
  expandZip(zipPath, dest);

  const files = listFiles(dest);
  const xmlFiles = files.filter((f) => f.endsWith('.xml'));
  const blockJs = files.filter((f) => /block[/\\]|\/block\//i.test(f) && f.endsWith('.js'));
  const genJs = files.filter((f) => /generator[/\\]|\/generator\//i.test(f) && f.endsWith('.js'));
  const pyLib = files.filter((f) => f.endsWith('.py'));
  const html = files.filter((f) => f.endsWith('.html'));

  let manifest = null;
  for (const f of files) {
    if (f.endsWith('package.json') || f.endsWith('index.json') || f.endsWith('mixly.json')) {
      manifest = { file: f, data: readJsonMaybe(join(dest, f)) };
      break;
    }
  }

  const mainXml = xmlFiles[0] ? readFileSync(join(dest, xmlFiles[0]), 'utf8') : '';
  const categories = mainXml ? parseMixlyXml(mainXml) : [];
  const allBlockTypes = new Set();
  categories.forEach((c) => c.blocks.forEach((b) => allBlockTypes.add(b)));

  let blockTypeCount = 0;
  for (const f of blockJs) {
    const js = readFileSync(join(dest, f), 'utf8');
    const s = countBlocklyTypes(js);
    blockTypeCount += s.size;
    s.forEach((t) => allBlockTypes.add(t));
  }

  report.push({
    zip: zipName,
    bytes: statSync(zipPath).size,
    rootFolder: files[0]?.split('/')[0] || base,
    fileCount: files.length,
    xmlFiles,
    blockJs,
    genJs,
    pyLibCount: pyLib.length,
    htmlDocs: html,
    manifest,
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      colour: c.colour,
      blockCount: c.blockCount
    })),
    uniqueBlocklyTypesInJs: blockTypeCount,
    uniqueTypesInXml: allBlockTypes.size,
    sampleBlocks: [...allBlockTypes].slice(0, 8)
  });
}

const outPath = join(inspectDir, 'report.json');
mkdirSync(inspectDir, { recursive: true });
writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');

for (const r of report) {
  console.log('\n##', r.zip, `(${(r.bytes / 1024).toFixed(1)} KB)`);
  console.log('  files:', r.fileCount, '| py:', r.pyLibCount, '| xml:', r.xmlFiles.join(', ') || '(none)');
  console.log('  block.js:', r.blockJs.join(', ') || '(none)');
  console.log('  generator.js:', r.genJs.join(', ') || '(none)');
  if (r.manifest?.file) console.log('  manifest:', r.manifest.file);
  console.log('  categories:', r.categories.length);
  r.categories.forEach((c) => console.log(`    - ${c.id} ${c.name} (${c.blockCount} blocks)`));
  console.log('  block types (js):', r.uniqueBlocklyTypesInJs, '| xml types:', r.uniqueTypesInXml);
}

console.log('\nWrote', outPath);