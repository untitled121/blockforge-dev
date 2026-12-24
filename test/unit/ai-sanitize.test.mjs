import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const dir = dirname(fileURLToPath(import.meta.url));
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(join(dir, '../../src/renderer/ai/workspace-sanitize.js'), 'utf8'), ctx);
vm.runInContext(readFileSync(join(dir, '../../src/renderer/ai/parse-response.js'), 'utf8'), ctx);

const sanitize = ctx.window.BF.aiWorkspaceSanitize.sanitizeWorkspace;

const bad = {
  blocks: {
    languageVersion: 0,
    blocks: [{
      type: 'bf_car_forever',
      id: 'u*D.#H=B5_sWaysi7W34',
      inputs: {
        DO: {
          block: {
            type: 'bf_car_mecanum_vector',
            id: 'u*D.#H=B5_sWaysi7W34',
            next: {}
          }
        }
      }
    }]
  }
};

const fixed = sanitize(bad);
const b = fixed.blocks.blocks[0].inputs.DO.block;
if (b.id !== undefined || b.next) {
  console.error('FAIL sanitize id/next', b);
  process.exit(1);
}

const sleepWrong = {
  blocks: {
    languageVersion: 0,
    blocks: [{
      type: 'bf_car_sleep_ms',
      inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 5000 } } } }
    }]
  }
};
const sleepFixed = sanitize(sleepWrong).blocks.blocks[0];
var sleepBlk = sleepFixed.type === 'bf_car_forever' && sleepFixed.inputs.DO
  ? sleepFixed.inputs.DO.block : sleepFixed;
if (!sleepBlk || sleepBlk.type !== 'bf_car_sleep_ms' || sleepBlk.fields.MS !== 5000) {
  console.error('FAIL sleep_ms hoist', sleepFixed);
  process.exit(1);
}

const orphanGreen = {
  blocks: {
    languageVersion: 0,
    blocks: [
      { type: 'bf_car_forever', inputs: {} },
      { type: 'bf_car_rgb_preset', fields: { COLOR: 'green' } }
    ]
  }
};
const merged = sanitize(orphanGreen).blocks.blocks;
if (merged.length !== 1 || merged[0].type !== 'bf_car_forever') {
  console.error('FAIL normalizeProgramLayout count', merged);
  process.exit(1);
}
var doB = merged[0].inputs && merged[0].inputs.DO && merged[0].inputs.DO.block;
if (!doB || doB.type !== 'bf_car_rgb_preset' || doB.fields.COLOR !== 'green') {
  console.error('FAIL orphan into DO', doB);
  process.exit(1);
}

const bareDo = {
  blocks: {
    languageVersion: 0,
    blocks: [{
      type: 'bf_car_forever',
      inputs: {
        DO: { type: 'bf_car_rgb_preset', fields: { COLOR: 'green' } }
      }
    }]
  }
};
const bareFixed = sanitize(bareDo).blocks.blocks[0].inputs.DO.block;
if (!bareFixed || bareFixed.type !== 'bf_car_rgb_preset') {
  console.error('FAIL bare DO block wrap', bareFixed);
  process.exit(1);
}

console.log('ai-sanitize.test.mjs OK');