/**
 * 从从 mixly_zips 目录拷贝 zip 并展开已知包到 firmware/blocks/
 * 用法：npm run ingest:mixly-zips -- "K:\path\to\mixly_zips"
 */
import { copyFileSync, mkdirSync, existsSync, cpSync, readdirSync } from 'fs';
import { execSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { BLOCKS_ROOT } from './block-sdk-paths.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

const src = process.argv[2];
if (!src || !existsSync(src)) {
  console.error('请传入 mixly_zips 目录路径');
  process.exit(1);
}

const zipsDir = join(BLOCKS_ROOT, 'zips');
const pkgDir = join(BLOCKS_ROOT, 'packages');
mkdirSync(zipsDir, { recursive: true });
mkdirSync(pkgDir, { recursive: true });

for (const name of readdirSync(src)) {
  if (name.endsWith('.zip')) {
    copyFileSync(join(src, name), join(zipsDir, name));
    console.log('zip:', name);
  }
}

const mazeSrc = join(src, 'yugege_maze');
if (existsSync(mazeSrc)) {
  const dest = join(pkgDir, 'maze-v2');
  cpSync(mazeSrc, dest, { recursive: true });
  console.log('package: maze-v2');
}

try {
  execSync('node scripts/unpack-block-zips.mjs', { cwd: repoRoot, stdio: 'inherit' });
} catch (e) {
  console.warn('unpack:block-zips skipped:', e.message);
}

console.log('ingest 完成 ->', BLOCKS_ROOT);