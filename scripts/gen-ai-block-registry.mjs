/**
 * @deprecated 请使用 gen-ai-manifest.mjs（同源生成 manifest + block-registry）
 */
import { execSync } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
execSync('node scripts/gen-ai-manifest.mjs', { cwd: repo, stdio: 'inherit' });