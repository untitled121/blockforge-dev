/**
 * BlockForge - 网络积木代码生成
 * ---------------------------------------------------------------
 * 这里体现了"扩展包"的正确做法：新增一类积木只需要
 *   1) 新建 blocks/xxx.js 定义外观
 *   2) 新建 generators/xxx.js 注册生成函数，并用 useInclude/useGlobal 声明依赖
 * 完全不需要改动主生成器或主程序。
 */
(function (global) {
  'use strict';

  var gen = global.BF && global.BF.generator;
  if (!gen) throw new Error('BlockForge: 生成器未加载，generators/arduino-wifi.js 必须放在 generators/arduino.js 之后');

  var ATOMIC = (Blockly.Order && Blockly.Order.ATOMIC) || 0;
  var NONE = (Blockly.Order && Blockly.Order.NONE) || 99;

  /** C++ 字符串字面量转义 */
  function cstr(s) {
    return '"' + String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\r?\n/g, ' ') + '"';
  }

  /* ---------- 可复用的辅助函数（按需注入，不用的积木不会带进来） ---------- */

  var HELPER_CONNECT = [
    '// 连接 WiFi：带超时，避免没网时程序永久卡在 setup 里',
    'static bool bf_wifiConnect(const String& ssid, const String& pass, unsigned long timeoutMs) {',
    '  WiFi.mode(WIFI_STA);',
    '  WiFi.begin(ssid.c_str(), pass.c_str());',
    '  unsigned long t0 = millis();',
    '  while (WiFi.status() != WL_CONNECTED && millis() - t0 < timeoutMs) {',
    '    delay(200);',
    '  }',
    '  return WiFi.status() == WL_CONNECTED;',
    '}'
  ].join('\n');

  var HELPER_HTTP_CODE = 'static int bf_httpCode = 0;   // 最近一次 HTTP 请求的状态码';

  var HELPER_GET = [
    'static String bf_httpGet(const String& url) {',
    '  HTTPClient http;',
    '  String body = "";',
    '  http.begin(url);',
    '  bf_httpCode = http.GET();',
    '  if (bf_httpCode > 0) {',
    '    body = http.getString();',
    '  }',
    '  http.end();',
    '  return body;',
    '}'
  ].join('\n');

  var HELPER_POST = [
    'static void bf_httpPost(const String& url, const String& data) {',
    '  HTTPClient http;',
    '  http.begin(url);',
    '  http.addHeader("Content-Type", "text/plain");',
    '  bf_httpCode = http.POST(data);',
    '  http.end();',
    '}'
  ].join('\n');

  /* ================= 积木 → C++ ================= */

  gen.forBlock['bf_wifi_connect'] = function (block) {
    gen.useInclude('WiFi.h');
    gen.useGlobal(HELPER_CONNECT);

    var ssid = cstr(block.getFieldValue('SSID'));
    var pass = cstr(block.getFieldValue('PASS'));
    var sec = Number(block.getFieldValue('TIMEOUT')) || 15;
    return 'bf_wifiConnect(' + ssid + ', ' + pass + ', ' + Math.round(sec * 1000) + 'UL);\n';
  };

  gen.forBlock['bf_wifi_connected'] = function () {
    gen.useInclude('WiFi.h');
    return ['(WiFi.status() == WL_CONNECTED)', ATOMIC];
  };

  gen.forBlock['bf_wifi_ip'] = function () {
    gen.useInclude('WiFi.h');
    return ['WiFi.localIP().toString()', ATOMIC];
  };

  gen.forBlock['bf_wifi_rssi'] = function () {
    gen.useInclude('WiFi.h');
    return ['WiFi.RSSI()', ATOMIC];
  };

  gen.forBlock['bf_http_get'] = function (block) {
    gen.useInclude('WiFi.h');
    gen.useInclude('HTTPClient.h');
    // 两个全局量分开注入：去重是按整段字符串比较的，
    // 若拼成一段，GET 和 POST 同时使用时 bf_httpCode 会被重复声明。
    gen.useGlobal(HELPER_HTTP_CODE);
    gen.useGlobal(HELPER_GET);

    var url = gen.valueToCode(block, 'URL', NONE) || '""';
    return ['bf_httpGet(' + url + ')', ATOMIC];
  };

  gen.forBlock['bf_http_post'] = function (block) {
    gen.useInclude('WiFi.h');
    gen.useInclude('HTTPClient.h');
    gen.useGlobal(HELPER_HTTP_CODE);
    gen.useGlobal(HELPER_POST);

    var url = gen.valueToCode(block, 'URL', NONE) || '""';
    var data = gen.valueToCode(block, 'DATA', NONE) || '""';
    return 'bf_httpPost(' + url + ', ' + data + ');\n';
  };

  gen.forBlock['bf_http_code'] = function () {
    gen.useGlobal(HELPER_HTTP_CODE);
    return ['bf_httpCode', ATOMIC];
  };
})(window);
