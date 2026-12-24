/* 固件/SDK 生成配置，随 profiles/*.json 维护 */
window.BF_PROFILES = {
  'car-motor-v1': {
    id: 'car-motor-v1',
    chassisKind: 'mecanum',
    entryFile: 'main.py',
    generator: {
      headerLines: [
        '# BlockForge — API 已内置于固件；新板请先「初始化固件」烧录 firmware_sc.bin',
        'from yugege_robot import YugegeRobot'
      ],
      initCalls: ['robot = YugegeRobot()'],
      loopWrapper: 'while True:'
    }
  },
  'car-modular-v2': {
    id: 'car-modular-v2',
    entryFile: 'main.py',
    generator: {
      headerLines: [
        '# BlockForge — 模块化套装（yg_* 库需已在板载）'
      ],
      initCalls: [],
      loopWrapper: 'while True:'
    }
  }
};