/**
 * 积木↔代码同步策略自检
 * 运行：node test/unit/code-sync.test.mjs 或 npm run test:sync
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..', '..');

function loadCodeSync() {
  const src = fs.readFileSync(path.join(root, 'src/renderer/code-sync.js'), 'utf8');
  const window = { BF: {} };
  const sandbox = { window: window, globalThis: window };
  vm.runInNewContext(src, sandbox);
  return window.BF.codeSync;
}

const sync = loadCodeSync();
let failed = 0;

function assert(name, cond) {
  if (cond) console.log('  ✓ ' + name);
  else { console.log('  ✗ ' + name); failed++; }
}

console.log('code-sync 策略\n');

assert('未手改时可覆盖编辑器', sync.canPushBlocksToEditor({ codeDirty: false, codeComposing: false, codeSyncMode: 'auto' }));
assert('手改后禁止覆盖', !sync.canPushBlocksToEditor({ codeDirty: true, codeComposing: false, codeSyncMode: 'auto' }));
assert('输入法组合中禁止覆盖', !sync.canPushBlocksToEditor({ codeDirty: false, codeComposing: true, codeSyncMode: 'auto' }));
assert('手动模式禁止自动覆盖', !sync.canPushBlocksToEditor({ codeDirty: false, codeComposing: false, codeSyncMode: 'manual' }));
assert('未手改且自动模式时允许覆盖', sync.canPushBlocksToEditor({ codeDirty: false, codeComposing: false, codeSyncMode: 'auto' }));
assert('force 时手动模式仍可刷新', sync.canPushBlocksToEditor({ codeSyncMode: 'manual' }, true));

assert('未手改时上传用生成代码', sync.resolveActiveCode({ codeDirty: false }, 'old_ed', 'from_blocks') === 'from_blocks');
assert('手改后上传用编辑器', sync.resolveActiveCode({ codeDirty: true }, 'hand', 'from_blocks') === 'hand');

assert('改回与积木一致可解除手改', sync.shouldClearDirty({ codeDirty: true }, 'same', 'same'));
assert('仍不一致保持手改', !sync.shouldClearDirty({ codeDirty: true }, 'a', 'b'));

assert('setValue 不算用户编辑', !sync.isUserEditorChange('setValue'));
assert('+sync 不算用户编辑', !sync.isUserEditorChange('+sync'));
assert('键入算用户编辑', sync.isUserEditorChange('+input'));

console.log('\nheadless 生成器（需 blockly 浏览器包，用简化脚本）');

const genPath = path.join(root, 'blocks/car/micropython-car.js');
if (fs.existsSync(genPath)) {
  console.log('  ✓ micropython-car 生成器文件存在');
} else {
  console.log('  ✗ 缺少 micropython-car.js');
  failed++;
}

console.log('\n结果：' + (failed ? failed + ' 项失败' : '全部通过'));
process.exit(failed ? 1 : 0);