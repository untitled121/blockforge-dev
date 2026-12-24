/**
 * 已废弃：API 内置于 firmware_sc.bin，不再向 firmware/on-device 同步明文 .py
 */
console.error(
  'sync-firmware 已停用：请将驱动打入 firmware_sc.bin，并更新 firmware/SDK_VERSION.json'
);
process.exit(1);