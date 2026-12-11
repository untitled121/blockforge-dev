/* 固件/SDK 生成配置，随 profiles/*.json 维护 */
window.BF_PROFILES = {
  'car-motor-v1': {
    id: 'car-motor-v1',
    chassisKind: 'mecanum',
    entryFile: 'main.py',
    generator: {
      headerLines: [
        '# BlockForge — 依赖板载 GuJian 驱动，请先「初始化固件」',
        'from yugege_robot import YugegeRobot'
      ],
      initCalls: ['robot = YugegeRobot()'],
      loopWrapper: 'while True:'
    }
  }
};