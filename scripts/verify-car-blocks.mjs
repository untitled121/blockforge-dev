import { readFileSync } from 'fs';
import { execSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { BLOCKS_CAR_DIR } from './block-sdk-paths.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');

const blocksPath = join(BLOCKS_CAR_DIR, 'blocks-api.js');
try {
  execSync(`node --check "${blocksPath.replace(/"/g, '\\"')}"`, { stdio: 'pipe' });
} catch (e) {
  console.error('blocks-api.js syntax error — 01–12 SDK 分类会无积木，请 npm run gen:car-blocks 或修复 block-sdk.config');
  process.exit(1);
}
const blocks = readFileSync(blocksPath, 'utf8');
const catalog = readFileSync(join(BLOCKS_CAR_DIR, 'toolbox-categories.js'), 'utf8');
const gen = readFileSync(join(BLOCKS_CAR_DIR, 'generators-api.js'), 'utf8');

const blockTypes = new Set([...blocks.matchAll(/Blockly\.Blocks\.(bf_car_\w+)/g)].map((m) => m[1]));
const genTypes = new Set([...gen.matchAll(/gen\.forBlock\['(bf_car_\w+)'\]/g)].map((m) => m[1]));
const toolboxTypes = new Set([...catalog.matchAll(/"type": "(bf_car_\w+)"/g)].map((m) => m[1]));

const missingGen = [...blockTypes].filter((t) => !genTypes.has(t));
const missingBlock = [...toolboxTypes].filter((t) => !blockTypes.has(t));

console.log('blocks', blockTypes.size, 'generators', genTypes.size, 'toolbox', toolboxTypes.size);
if (missingGen.length) console.error('missing generator:', missingGen);
if (missingBlock.length) console.error('missing block def:', missingBlock);
process.exit(missingGen.length || missingBlock.length ? 1 : 0);