import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');

/** 仓库根目录 blocks/：竞赛小车 SDK 积木域（契约 + IDE 运行时 + AI 清单） */
export const BLOCKS_ROOT = join(repo, 'blocks');
export const BLOCK_SDK_CONFIG = join(BLOCKS_ROOT, 'block-sdk.config.json');
export const BLOCKS_CAR_DIR = join(BLOCKS_ROOT, 'car');
export const BLOCKS_AI_DIR = join(BLOCKS_ROOT, 'ai');

export const PRIMARY_MIXLY_PKG = join(
  BLOCKS_ROOT,
  'packages',
  'esp32robot-v2.2',
  'yugege_esp32robot_mixly'
);
export const MAZE_PKG = join(BLOCKS_ROOT, 'packages', 'maze-v2');