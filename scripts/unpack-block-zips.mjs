/**
 * 将 firmware/blocks/zips/*.zip 展开到 packages/<module-id>/
 */
import { readFileSync, readdirSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { BLOCKS_ROOT } from './block-sdk-paths.mjs';

const manifest = JSON.parse(readFileSync(join(BLOCKS_ROOT, 'modules.manifest.json'), 'utf8'));

for (const m of manifest.modules) {
  if (m.type !== 'mixly-package' || !m.zip) continue;
  const zipPath = join(BLOCKS_ROOT, m.zip);
  if (!existsSync(zipPath)) {
    console.warn('zip missing:', m.zip);
    continue;
  }
  const dest = join(BLOCKS_ROOT, m.packageDir);
  if (existsSync(dest)) {
    execSync(
      `powershell -NoProfile -Command ${JSON.stringify(`Remove-Item -LiteralPath ${JSON.stringify(dest)} -Recurse -Force`)}`,
      { stdio: 'pipe' }
    );
  }
  mkdirSync(dest, { recursive: true });
  execSync(
    `powershell -NoProfile -Command ${JSON.stringify(`Expand-Archive -LiteralPath ${JSON.stringify(zipPath)} -DestinationPath ${JSON.stringify(dest)} -Force`)}`,
    { stdio: 'inherit' }
  );
  console.log('unpacked', m.id, '→', m.packageDir);
}