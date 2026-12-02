/**
 * BlockForge - 代码生成层
 * ---------------------------------------------------------------
 * 输入：Blockly 工作区（积木树）
 * 输出：可直接交给 arduino-cli 编译的 .ino 源码字符串
 *
 * 设计要点：
 *   1. setup / loop 由两个帽子块显式表达，不做隐式猜测
 *   2. 变量统一声明为 float（教学场景够用，避免类型推断复杂度）
 *   3. 内置积木（if/for/math/text/variables）也在此翻译，
 *      因为 Blockly 自带的是 JavaScript 生成器，不能直接用于 C++
 */
(function (global) {
  'use strict';

  /* ---------- 运算符优先级（取自 Blockly.Order，缺失时回退） ---------- */
  var O = (global.Blockly && Blockly.Order) || {};
  function ord(k, fallback) { return O[k] != null ? O[k] : fallback; }
  var ATOMIC = ord('ATOMIC', 0);
  var NONE = ord('NONE', 99);
  var ADDITIVE = ord('ADDITIVE', 7);
  var MULTIPLICATIVE = ord('MULTIPLICATIVE', 6);
  var RELATIONAL = ord('RELATIONAL', 9);
  var EQUALITY = ord('EQUALITY', 10);
  var LOGICAL_AND = ord('LOGICAL_AND', 14);
  var LOGICAL_OR = ord('LOGICAL_OR', 13);
  var UNARY = ord('UNARY', 5);

  var gen = new Blockly.Generator('Arduino');
  gen.forBlock = {};
  gen.INDENT = '  ';
  gen.INDENT_SIZE = 2;

  /* ---------- 依赖注入 ----------
   * 某些积木需要额外的头文件和辅助函数（WiFi、HTTP 等）。
   * 积木的生成函数在生成期间调用 useInclude / useGlobal 声明依赖，
   * 由 workspaceToCode 在拼装文件头时统一去重输出。
   * 这样任何扩展包都不用改主生成器。
   */
  var extraIncludes = [];
  var extraGlobals = [];

  function useInclude(name) {
    if (extraIncludes.indexOf(name) < 0) extraIncludes.push(name);
  }

  function useGlobal(code) {
    if (extraGlobals.indexOf(code) < 0) extraGlobals.push(code);
  }

  gen.useInclude = useInclude;
  gen.useGlobal = useGlobal;

  /* ---------- 变量名处理 ----------
   * 两个坑：
   *  1. Blockly v11 的变量字段 getValue() 返回的是「变量 ID」而不是名字，
   *     必须通过 getVariable()/getVariableById() 拿真正的名字。
   *  2. 中文变量名不能直接出现在 C++ 里，统一改写成 v1/v2 并保留注释说明。
   */
  var varMap = Object.create(null);
  var usedNames = Object.create(null);
  var varOrigin = Object.create(null);   // 生成名 -> 原始名
  var cnSeq = 0;

  function resetVarMap() {
    varMap = Object.create(null);
    usedNames = Object.create(null);
    varOrigin = Object.create(null);
    cnSeq = 0;
  }

  /** 取变量字段背后的真实变量名 */
  function rawVarName(block, fieldName) {
    var field = block.getField(fieldName || 'VAR');
    if (!field) return 'v';

    if (typeof field.getVariable === 'function') {
      var model = field.getVariable();
      if (model) {
        if (typeof model === 'string') return model;
        if (model.name) return model.name;
        if (typeof model.getName === 'function') return model.getName();
      }
    }

    var id = field.getValue();
    if (block.workspace && typeof block.workspace.getVariableById === 'function') {
      var found = block.workspace.getVariableById(id);
      if (found && found.name) return found.name;
    }
    return id || 'v';
  }

  function varName(raw) {
    if (varMap[raw]) return varMap[raw];

    var safe = String(raw).replace(/[^A-Za-z0-9_]/g, '_').replace(/^_+|_+$/g, '');
    var isAscii = /^[A-Za-z_][A-Za-z0-9_]*$/.test(safe);

    if (!isAscii) {
      safe = 'v' + (++cnSeq);      // 中文/符号名 → v1, v2 …
      varOrigin[safe] = raw;
    }

    var candidate = safe, n = 2;
    while (usedNames[candidate]) { candidate = safe + '_' + n++; }
    usedNames[candidate] = true;
    varMap[raw] = candidate;
    if (candidate !== safe) varOrigin[candidate] = raw;
    return candidate;
  }

  /* ================= 程序结构 ================= */

  gen.forBlock['bf_setup'] = function () { return ''; };  // 由 workspaceToCode 单独处理
  gen.forBlock['bf_loop'] = function () { return ''; };

  /* ================= 硬件 IO ================= */

  gen.forBlock['bf_pin_mode'] = function (block) {
    return 'pinMode(' + block.getFieldValue('PIN') + ', ' + block.getFieldValue('MODE') + ');\n';
  };

  gen.forBlock['bf_digital_write'] = function (block) {
    return 'digitalWrite(' + block.getFieldValue('PIN') + ', ' + block.getFieldValue('STATE') + ');\n';
  };

  gen.forBlock['bf_digital_read'] = function (block) {
    return ['digitalRead(' + block.getFieldValue('PIN') + ')', ATOMIC];
  };

  gen.forBlock['bf_analog_read'] = function (block) {
    return ['analogRead(' + block.getFieldValue('PIN') + ')', ATOMIC];
  };

  gen.forBlock['bf_pwm_write'] = function (block) {
    var v = gen.valueToCode(block, 'VALUE', NONE) || '0';
    return 'analogWrite(' + block.getFieldValue('PIN') + ', ' + v + ');\n';
  };

  /* ================= 时序 ================= */

  gen.forBlock['bf_delay'] = function (block) {
    var ms = gen.valueToCode(block, 'MS', NONE) || '1000';
    return 'delay(' + ms + ');\n';
  };

  /* ================= 串口 ================= */

  gen.forBlock['bf_serial_begin'] = function (block) {
    return 'Serial.begin(' + block.getFieldValue('BAUD') + ');\n';
  };

  gen.forBlock['bf_serial_print'] = function (block) {
    var v = gen.valueToCode(block, 'VALUE', NONE) || '""';
    var nl = block.getFieldValue('NL') === 'ln';
    return 'Serial.' + (nl ? 'println' : 'print') + '(' + v + ');\n';
  };

  gen.forBlock['bf_serial_plot'] = function (block) {
    var label = block.getFieldValue('LABEL') || 'value';
    var v = gen.valueToCode(block, 'VALUE', NONE) || '0';
    return 'Serial.print("' + label + ':");\nSerial.println(' + v + ');\n';
  };

  gen.forBlock['bf_serial_available'] = function () {
    return ['Serial.available()', ATOMIC];
  };

  gen.forBlock['bf_serial_read'] = function () {
    return ['Serial.read()', ATOMIC];
  };

  /* ================= 数学 ================= */

  gen.forBlock['bf_map'] = function (block) {
    var v = gen.valueToCode(block, 'VALUE', NONE) || '0';
    var code = 'map(' + v + ', ' +
      block.getFieldValue('FROM_LOW') + ', ' + block.getFieldValue('FROM_HIGH') + ', ' +
      block.getFieldValue('TO_LOW') + ', ' + block.getFieldValue('TO_HIGH') + ')';
    return [code, ATOMIC];
  };

  gen.forBlock['bf_constrain'] = function (block) {
    var v = gen.valueToCode(block, 'VALUE', NONE) || '0';
    return ['constrain(' + v + ', ' + block.getFieldValue('LOW') + ', ' + block.getFieldValue('HIGH') + ')', ATOMIC];
  };

  /* ================= Blockly 内置积木 → C++ ================= */

  gen.forBlock['logic_boolean'] = function (block) {
    return [block.getFieldValue('BOOL') === 'TRUE' ? 'true' : 'false', ATOMIC];
  };

  gen.forBlock['logic_negate'] = function (block) {
    var v = gen.valueToCode(block, 'BOOL', UNARY) || 'false';
    return ['(!' + v + ')', UNARY];
  };

  gen.forBlock['logic_operation'] = function (block) {
    var op = block.getFieldValue('OP') === 'AND' ? '&&' : '||';
    var p = op === '&&' ? LOGICAL_AND : LOGICAL_OR;
    var a = gen.valueToCode(block, 'A', p) || 'false';
    var b = gen.valueToCode(block, 'B', p) || 'false';
    return [a + ' ' + op + ' ' + b, p];
  };

  gen.forBlock['logic_compare'] = function (block) {
    var map = { EQ: '==', NEQ: '!=', LT: '<', LTE: '<=', GT: '>', GTE: '>=' };
    var op = map[block.getFieldValue('OP')] || '==';
    var p = (op === '==' || op === '!=') ? EQUALITY : RELATIONAL;
    var a = gen.valueToCode(block, 'A', p) || '0';
    var b = gen.valueToCode(block, 'B', p) || '0';
    return [a + ' ' + op + ' ' + b, p];
  };

  gen.forBlock['controls_if'] = function (block) {
    var code = '', n = 0;
    do {
      var cond = gen.valueToCode(block, 'IF' + n, NONE) || 'false';
      var branch = gen.statementToCode(block, 'DO' + n);
      code += (n === 0 ? 'if (' : 'else if (') + cond + ') {\n' + branch + '} ';
      n++;
    } while (block.getInput('IF' + n));
    if (block.getInput('ELSE')) {
      code += 'else {\n' + gen.statementToCode(block, 'ELSE') + '}';
    }
    return code + '\n';
  };

  gen.forBlock['controls_repeat_ext'] = function (block) {
    var n = gen.valueToCode(block, 'TIMES', NONE) || '0';
    var branch = gen.statementToCode(block, 'DO');
    return 'for (int i = 0; i < ' + n + '; i++) {\n' + branch + '}\n';
  };

  gen.forBlock['controls_whileUntil'] = function (block) {
    var until = block.getFieldValue('MODE') === 'UNTIL';
    var cond = gen.valueToCode(block, 'BOOL', NONE) || 'false';
    var branch = gen.statementToCode(block, 'DO');
    return 'while (' + (until ? '!' : '') + '(' + cond + ')) {\n' + branch + '}\n';
  };

  gen.forBlock['controls_for'] = function (block) {
    var v = varName(rawVarName(block) || 'i');
    var from = gen.valueToCode(block, 'FROM', NONE) || '0';
    var to = gen.valueToCode(block, 'TO', NONE) || '0';
    var by = gen.valueToCode(block, 'BY', NONE) || '1';
    var branch = gen.statementToCode(block, 'DO');
    var cmp = '((' + by + ') >= 0) ? "<=" : ">="';
    return 'for (float ' + v + ' = ' + from + '; ' + v + ' ' + cmp + ' ' + to + '; ' + v + ' += ' + by + ') {\n' +
      branch + '}\n';
  };

  gen.forBlock['controls_flow_statements'] = function (block) {
    return block.getFieldValue('FLOW') === 'BREAK' ? 'break;\n' : 'continue;\n';
  };

  gen.forBlock['math_number'] = function (block) {
    var n = Number(block.getFieldValue('NUM'));
    return [String(n), ATOMIC];
  };

  gen.forBlock['math_arithmetic'] = function (block) {
    var map = {
      ADD: [' + ', ADDITIVE], MINUS: [' - ', ADDITIVE],
      MULTIPLY: [' * ', MULTIPLICATIVE], DIVIDE: [' / ', MULTIPLICATIVE],
      POWER: ['pow', null]
    };
    var op = block.getFieldValue('OP');
    var m = map[op] || map.ADD;
    var a, b;

    if (op === 'POWER') {
      a = gen.valueToCode(block, 'A', NONE) || '0';
      b = gen.valueToCode(block, 'B', NONE) || '0';
      return ['pow(' + a + ', ' + b + ')', ATOMIC];
    }

    // 关键：子表达式要按「当前运算符的优先级」去取，
    // 否则 (1+2)*3 会输出成 1 + 2 * 3，语义直接错掉。
    // 右操作数再高半级，保证减法/除法的左结合正确：a - (b - c)。
    a = gen.valueToCode(block, 'A', m[1]) || '0';
    b = gen.valueToCode(block, 'B', m[1] + 0.5) || '0';

    return [a + m[0] + b, m[1]];
  };

  gen.forBlock['math_single'] = function (block) {
    var op = block.getFieldValue('OP');
    var v = gen.valueToCode(block, 'NUM', NONE) || '0';
    var map = { ROOT: 'sqrt', ABS: 'abs', NEG: '-', LN: 'log', LOG10: 'log10', EXP: 'exp', POW10: null };
    if (op === 'POW10') return ['pow(10, ' + v + ')', ATOMIC];
    if (op === 'NEG') return ['(-' + v + ')', UNARY];
    return [map[op] + '(' + v + ')', ATOMIC];
  };

  gen.forBlock['math_modulo'] = function (block) {
    var a = gen.valueToCode(block, 'DIVIDEND', NONE) || '0';
    var b = gen.valueToCode(block, 'DIVISOR', NONE) || '1';
    return ['(fmod(' + a + ', ' + b + '))', ATOMIC];
  };

  gen.forBlock['math_round'] = function (block) {
    var op = block.getFieldValue('OP');
    var fn = op === 'ROUND' ? 'round' : (op === 'ROUNDUP' ? 'ceil' : 'floor');
    var v = gen.valueToCode(block, 'NUM', NONE) || '0';
    return [fn + '(' + v + ')', ATOMIC];
  };

  gen.forBlock['math_random_int'] = function (block) {
    var a = gen.valueToCode(block, 'FROM', NONE) || '0';
    var b = gen.valueToCode(block, 'TO', NONE) || '100';
    return ['random((' + a + '), (' + b + '))', ATOMIC];
  };

  gen.forBlock['text'] = function (block) {
    var t = block.getFieldValue('TEXT') || '';
    return ['"' + String(t).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"', ATOMIC];
  };

  gen.forBlock['text_join'] = function (block) {
    var n = block.itemCount_ || 2, parts = [];
    for (var i = 0; i < n; i++) {
      parts.push('String(' + (gen.valueToCode(block, 'ADD' + i, NONE) || '""') + ')');
    }
    return ['(' + parts.join(' + ') + ')', ADDITIVE];
  };

  gen.forBlock['text_length'] = function (block) {
    var v = gen.valueToCode(block, 'VALUE', NONE) || '""';
    return ['String(' + v + ').length()', ATOMIC];
  };

  gen.forBlock['variables_get'] = function (block) {
    return [varName(rawVarName(block)), ATOMIC];
  };

  gen.forBlock['variables_set'] = function (block) {
    var v = varName(rawVarName(block));
    var val = gen.valueToCode(block, 'VALUE', NONE) || '0';
    return v + ' = ' + val + ';\n';
  };

  gen.forBlock['math_change'] = function (block) {
    var v = varName(rawVarName(block));
    var d = gen.valueToCode(block, 'DELTA', ADDITIVE) || '1';
    return v + ' += ' + d + ';\n';
  };

  /* ================= 顶层组装 ================= */

  /**
   * 收集工作区里所有会被赋值的变量，用于在文件头统一声明。
   * 为什么要预扫描：C++ 必须先声明后使用，而积木树的顺序不代表赋值顺序。
   */
  function collectVars(workspace) {
    var names = [];
    workspace.getAllBlocks(false).forEach(function (b) {
      if (b.type === 'variables_set' || b.type === 'math_change' || b.type === 'variables_get') {
        var n = rawVarName(b);
        if (n && names.indexOf(n) < 0) names.push(n);
      }
    });
    return names;
  }

  var HEADER = [
    '/*',
    ' * 本文件由 BlockForge 自动生成',
    ' * 板卡：{BOARD}',
    ' * 生成时间：{TIME}',
    ' * 手工修改的内容在下次生成时会被覆盖',
    ' */',
    ''
  ].join('\n');

  /* ================= 语句链遍历（自实现） =================
   * 不直接复用 Blockly 的 blockToCode/scrub_：它的语句链拼接依赖
   * 基类内部状态（isInitialized、STATEMENT_PREFIX 等），
   * 一旦重写 workspaceToCode 就容易出现「一条链只生成第一个积木」。
   * 这里用 40 行自己走一遍连接关系，行为完全可预测，
   * 也不会随 Blockly 版本升级而失效。
   */

  function emit(block, thisOnly) {
    if (!block) return '';
    var fn = gen.forBlock[block.type];
    if (!fn) throw new Error('未注册的积木类型：' + block.type);
    var res = fn.call(gen, block, thisOnly);

    // 值块必须把 [代码, 优先级] 元组原样透传出去，
    // 否则上层拿不到优先级，就永远不会补括号（(1+2)*3 会变成 1+2*3）。
    if (thisOnly) return res;

    var code = Array.isArray(res) ? res[0] : (res || '');
    var next = block.getNextBlock();
    if (next) code += emit(next, false);
    return code;
  }

  function statement(block, inputName) {
    var target = block.getInputTargetBlock(inputName);
    if (!target) return '';
    var code = emit(target, false);
    return code ? gen.prefixLines(code, gen.INDENT) : '';
  }

  function value(block, inputName, order) {
    var target = block.getInputTargetBlock(inputName);
    if (!target) return '';
    var res = emit(target, true);
    var code = Array.isArray(res) ? res[0] : (res || '');
    var outer = Array.isArray(res) && typeof res[1] === 'number' ? res[1] : ATOMIC;
    if (typeof order === 'number' && outer > order) code = '(' + code + ')';
    return code;
  }

  gen.blockToCode = function (block, thisOnly) { return emit(block, !!thisOnly); };
  gen.statementToCode = function (block, inputName) { return statement(block, inputName); };
  gen.valueToCode = function (block, inputName, order) { return value(block, inputName, order); };

  /** 生成完整 .ino 源码 */
  gen.workspaceToCode = function (workspace) {
    resetVarMap();
    extraIncludes = [];
    extraGlobals = [];

    var board = (global.BF && global.BF.currentBoard) || {};
    var decls = [];
    var vars = collectVars(workspace);
    vars.forEach(function (n) {
      decls.push('float ' + varName(n) + ' = 0;');
    });

    var setupBody = '', loopBody = '';

    workspace.getTopBlocks(true).forEach(function (b) {
      if (b.type === 'bf_setup') {
        setupBody += gen.statementToCode(b, 'DO');
      } else if (b.type === 'bf_loop') {
        loopBody += gen.statementToCode(b, 'DO');
      } else if (b.type === 'procedures_defnoreturn' || b.type === 'procedures_defreturn') {
        // 预留：函数定义暂不参与拼装
      } else if (b.outputConnection || b.previousConnection) {
        // 散落在画布上的孤立块：不生成，避免产出无法编译的代码
      }
    });

    var out = HEADER
      .replace('{BOARD}', board.name || 'unknown')
      .replace('{TIME}', new Date().toLocaleString('zh-CN'));

    // 顺序必须是：文件头 → 头文件 → 全局对象/辅助函数 → 全局变量 → setup/loop
    if (extraIncludes.length) {
      out += extraIncludes.map(function (n) { return '#include <' + n + '>'; }).join('\n') + '\n\n';
    }

    if (extraGlobals.length) {
      out += extraGlobals.join('\n\n') + '\n\n';
    }

    if (decls.length) out += decls.join('\n') + '\n\n';

    out += 'void setup() {\n';
    out += setupBody || '  // 在"初始化 setup"积木里添加内容\n';
    out += '}\n\n';

    out += 'void loop() {\n';
    out += loopBody || '  // 在"重复执行 loop"积木里添加内容\n';
    out += '}\n';

    return out;
  };

  global.BF = global.BF || {};
  global.BF.generator = gen;
})(window);
