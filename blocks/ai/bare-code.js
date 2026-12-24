/**
 * 用户明确要求「不调用库」时的裸机 MicroPython 模板（与实车验证一致：板载 WS2812 @ GPIO48）
 */
(function (global) {
  'use strict';

  var ONBOARD_RGB_MAIN = [
    '# BlockForge — 板载 RGB 裸机试灯（不依赖 yugege_robot）',
    'from machine import Pin',
    'from neopixel import NeoPixel',
    'import time',
    '',
    'PIN_BOARD = 48   # 板载状态灯；不亮可改接线文档中的引脚',
    'np = NeoPixel(Pin(PIN_BOARD, Pin.OUT), 1)',
    '',
    'def show(rgb):',
    '    np[0] = rgb',
    '    np.write()',
    '',
    'show((32, 0, 0))   # 红',
    'print("bare onboard RGB OK")',
    '',
    'while True:',
    '    time.sleep(0.5)'
  ].join('\n');

  function wantsNoLibrary(text) {
    return /不调用库|不用库|不要库|不用\s*yugege|裸机|neopixel|不要\s*robot/i.test(String(text || ''));
  }

  function wantsOnboardLight(text) {
    return /板载|RGB|状态灯|灯亮|亮.*灯|绿灯|红灯|蓝灯/i.test(String(text || ''));
  }

  function tryBareOnboardRgb(userText) {
    if (!wantsNoLibrary(userText) || !wantsOnboardLight(userText)) return null;
    return {
      summary: '已按「不调用库」填入板载 RGB 裸机代码（GPIO48 + neopixel），请直接上传。',
      code: ONBOARD_RGB_MAIN
    };
  }

  global.BF = global.BF || {};
  global.BF.aiBareCode = {
    tryBareOnboardRgb: tryBareOnboardRgb,
    ONBOARD_RGB_MAIN: ONBOARD_RGB_MAIN
  };
})(window);