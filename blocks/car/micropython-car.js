/**
 * BlockForge — MicroPython（竞赛小车）代码生成
 */
(function (global) {
  'use strict';

  var O = (global.Blockly && Blockly.Order) || {};
  function ord(k, fb) { return O[k] != null ? O[k] : fb; }
  var ATOMIC = ord('ATOMIC', 0);
  var NONE = ord('NONE', 99);
  var ADDITIVE = ord('ADDITIVE', 7);
  var MULTIPLICATIVE = ord('MULTIPLICATIVE', 6);
  var RELATIONAL = ord('RELATIONAL', 9);
  var EQUALITY = ord('EQUALITY', 10);
  var LOGICAL_AND = ord('LOGICAL_AND', 14);
  var LOGICAL_OR = ord('LOGICAL_OR', 13);
  var UNARY = ord('UNARY', 5);

  var gen = new Blockly.Generator('MicroPython');
  gen.forBlock = {};
  gen.INDENT = '    ';
  gen.INDENT_SIZE = 4;

  var needsTime = false;
  var needsMath = false;
  var needsRandom = false;
  var needsLine = false;

  var varMap = Object.create(null);
  var varSeq = 0;

  function resetVarMap() {
    varMap = Object.create(null);
    varSeq = 0;
  }

  function rawVarName(block) {
    var field = block.getField('VAR');
    if (!field) return 'v';
    if (typeof field.getVariable === 'function') {
      var model = field.getVariable();
      if (model && model.name) return model.name;
    }
    return field.getValue() || 'v';
  }

  function varName(raw) {
    if (varMap[raw]) return varMap[raw];
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(raw)) {
      varMap[raw] = raw;
      return raw;
    }
    varSeq += 1;
    var n = 'v' + varSeq;
    varMap[raw] = n;
    return n;
  }

  function pyStr(s) {
    return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
  }

  /* ================= 小车 SDK ================= */

  gen.forBlock['bf_car_setup'] = function () { return ''; };
  gen.forBlock['bf_car_forever'] = function () { return ''; };

  gen.forBlock['bf_car_line_init'] = function () {
    needsLine = true;
    return '_bf_line.init()\n';
  };

  gen.forBlock['bf_car_line_on'] = function (block) {
    needsLine = true;
    var probe = block.getFieldValue('PROBE');
    if (probe == null) probe = block.getFieldValue('IDX');
    return ['_bf_line.is_on_line(' + probe + ')', ATOMIC];
  };

  gen.forBlock['bf_car_line_cross'] = function () {
    needsLine = true;
    return ['_bf_line.cross_detected()', ATOMIC];
  };

  gen.forBlock['bf_car_line_error'] = function () {
    needsLine = true;
    return ['_bf_line.error_weighted()[0]', ATOMIC];
  };

  gen.forBlock['bf_car_line_mask'] = function () {
    needsLine = true;
    return ['_bf_line.digital_mask()', ATOMIC];
  };

  gen.forBlock['bf_car_sleep_ms'] = function (block) {
    needsTime = true;
    return 'time.sleep_ms(' + block.getFieldValue('MS') + ')\n';
  };

  /* ================= Blockly 内置 → Python ================= */

  gen.forBlock['logic_boolean'] = function (block) {
    return [block.getFieldValue('BOOL') === 'TRUE' ? 'True' : 'False', ATOMIC];
  };

  gen.forBlock['logic_negate'] = function (block) {
    var v = gen.valueToCode(block, 'BOOL', UNARY) || 'False';
    return ['(not ' + v + ')', UNARY];
  };

  gen.forBlock['logic_operation'] = function (block) {
    var op = block.getFieldValue('OP') === 'AND' ? 'and' : 'or';
    var p = op === 'and' ? LOGICAL_AND : LOGICAL_OR;
    var a = gen.valueToCode(block, 'A', p) || 'False';
    var b = gen.valueToCode(block, 'B', p) || 'False';
    return ['(' + a + ' ' + op + ' ' + b + ')', p];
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
    var code = '';
    var n = 0;
    do {
      var cond = gen.valueToCode(block, 'IF' + n, NONE) || 'False';
      var branch = gen.statementToCode(block, 'DO' + n);
      code += (n === 0 ? 'if ' : 'elif ') + cond + ':\n' + (branch || gen.INDENT + 'pass\n');
      n++;
    } while (block.getInput('IF' + n));
    if (block.getInput('ELSE')) {
      var el = gen.statementToCode(block, 'ELSE');
      code += 'else:\n' + (el || gen.INDENT + 'pass\n');
    }
    return code + '\n';
  };

  gen.forBlock['controls_repeat_ext'] = function (block) {
    var n = gen.valueToCode(block, 'TIMES', NONE) || '0';
    var branch = gen.statementToCode(block, 'DO');
    return 'for _ in range(int(' + n + ')):\n' + (branch || gen.INDENT + 'pass\n');
  };

  gen.forBlock['controls_whileUntil'] = function (block) {
    var until = block.getFieldValue('MODE') === 'UNTIL';
    var cond = gen.valueToCode(block, 'BOOL', NONE) || 'False';
    var branch = gen.statementToCode(block, 'DO');
    return 'while ' + (until ? 'not (' + cond + ')' : '(' + cond + ')') + ':\n' +
      (branch || gen.INDENT + 'pass\n');
  };

  gen.forBlock['controls_for'] = function (block) {
    var v = varName(rawVarName(block) || 'i');
    var start = gen.valueToCode(block, 'FROM', NONE) || '0';
    var end = gen.valueToCode(block, 'TO', NONE) || '0';
    var step = gen.valueToCode(block, 'BY', NONE) || '1';
    var branch = gen.statementToCode(block, 'DO');
    return 'for ' + v + ' in range(int(' + start + '), int(' + end + ') + 1, int(' + step + ')):\n' +
      (branch || gen.INDENT + 'pass\n');
  };

  gen.forBlock['controls_flow_statements'] = function (block) {
    return block.getFieldValue('FLOW') === 'BREAK' ? 'break\n' : 'continue\n';
  };

  gen.forBlock['math_number'] = function (block) {
    return [String(Number(block.getFieldValue('NUM'))), ATOMIC];
  };

  gen.forBlock['math_arithmetic'] = function (block) {
    var map = {
      ADD: [' + ', ADDITIVE], MINUS: [' - ', ADDITIVE],
      MULTIPLY: [' * ', MULTIPLICATIVE], DIVIDE: [' / ', MULTIPLICATIVE],
      POWER: ['**', MULTIPLICATIVE]
    };
    var op = block.getFieldValue('OP');
    var m = map[op] || map.ADD;
    var a = gen.valueToCode(block, 'A', m[1]) || '0';
    var b = gen.valueToCode(block, 'B', m[1] + 0.5) || '0';
    if (op === 'POWER') return ['(' + a + ' ** ' + b + ')', MULTIPLICATIVE];
    return [a + m[0] + b, m[1]];
  };

  gen.forBlock['math_single'] = function (block) {
    needsMath = true;
    var op = block.getFieldValue('OP');
    var v = gen.valueToCode(block, 'NUM', NONE) || '0';
    var map = { ROOT: 'sqrt', ABS: 'abs', LN: 'log', LOG10: 'log10', EXP: 'exp', NEG: '-', POW10: 'pow10' };
    if (op === 'NEG') return ['(-' + v + ')', UNARY];
    if (op === 'POW10') return ['(10 ** ' + v + ')', ATOMIC];
    return ['math.' + map[op] + '(' + v + ')', ATOMIC];
  };

  gen.forBlock['math_modulo'] = function (block) {
    var a = gen.valueToCode(block, 'DIVIDEND', NONE) || '0';
    var b = gen.valueToCode(block, 'DIVISOR', NONE) || '1';
    return ['(' + a + ' % ' + b + ')', MULTIPLICATIVE];
  };

  gen.forBlock['math_round'] = function (block) {
    needsMath = true;
    var fn = block.getFieldValue('OP') === 'ROUND' ? 'round' : (block.getFieldValue('OP') === 'ROUNDUP' ? 'ceil' : 'floor');
    var v = gen.valueToCode(block, 'NUM', NONE) || '0';
    return ['math.' + fn + '(' + v + ')', ATOMIC];
  };

  gen.forBlock['math_random_int'] = function (block) {
    needsRandom = true;
    var a = gen.valueToCode(block, 'FROM', NONE) || '0';
    var b = gen.valueToCode(block, 'TO', NONE) || '100';
    return ['random.randint(int(' + a + '), int(' + b + '))', ATOMIC];
  };

  gen.forBlock['bf_map'] = function (block) {
    var v = gen.valueToCode(block, 'VALUE', NONE) || '0';
    var fl = block.getFieldValue('FROM_LOW');
    var fh = block.getFieldValue('FROM_HIGH');
    var tl = block.getFieldValue('TO_LOW');
    var th = block.getFieldValue('TO_HIGH');
    var code = '((' + v + ' - ' + fl + ') * (' + th + ' - ' + tl + ') / (' + fh + ' - ' + fl + ') + ' + tl + ')';
    return ['(' + code + ')', ATOMIC];
  };

  gen.forBlock['bf_constrain'] = function (block) {
    var v = gen.valueToCode(block, 'VALUE', NONE) || '0';
    var lo = block.getFieldValue('LOW');
    var hi = block.getFieldValue('HIGH');
    return ['max(' + lo + ', min(' + hi + ', ' + v + '))', ATOMIC];
  };

  gen.forBlock['text'] = function (block) {
    return [pyStr(block.getFieldValue('TEXT') || ''), ATOMIC];
  };

  gen.forBlock['text_join'] = function (block) {
    var n = block.itemCount_ || 2;
    var parts = [];
    for (var i = 0; i < n; i++) {
      parts.push('str(' + (gen.valueToCode(block, 'ADD' + i, NONE) || '""') + ')');
    }
    return ['(' + parts.join(' + ') + ')', ADDITIVE];
  };

  gen.forBlock['text_length'] = function (block) {
    var v = gen.valueToCode(block, 'VALUE', NONE) || '""';
    return ['len(' + v + ')', ATOMIC];
  };

  gen.forBlock['variables_get'] = function (block) {
    return [varName(rawVarName(block)), ATOMIC];
  };

  gen.forBlock['variables_set'] = function (block) {
    var v = varName(rawVarName(block));
    var val = gen.valueToCode(block, 'VALUE', NONE) || '0';
    return v + ' = ' + val + '\n';
  };

  gen.forBlock['math_change'] = function (block) {
    var v = varName(rawVarName(block));
    var d = gen.valueToCode(block, 'DELTA', ADDITIVE) || '1';
    return v + ' += ' + d + '\n';
  };

  function emit(block, thisOnly) {
    if (!block) return '';
    var fn = gen.forBlock[block.type];
    if (!fn) throw new Error('未注册的积木类型：' + block.type);
    var res = fn.call(block, block, thisOnly);
    if (thisOnly) return res;
    if (Array.isArray(res)) return res;
    var code = res || '';
    var next = block.getNextBlock();
    if (next) code += emit(next, false);
    return code;
  }

  function statement(block, inputName) {
    var target = block.getInputTargetBlock(inputName);
    if (!target) return '';
    var code = emit(target, false);
    return code ? indentBlock(code, gen.INDENT) : '';
  }

  /** 启动区语句在模块顶层，不要缩进；循环内语句必须缩进 */
  function emitStatementChain(block, inputName) {
    var target = block.getInputTargetBlock(inputName);
    if (!target) return '';
    return emit(target, false) || '';
  }

  function indentBlock(code, indent) {
    if (!code || !String(code).trim()) return '';
    var ind = indent != null ? String(indent) : gen.INDENT;
    if (typeof gen.prefixLines === 'function') {
      return gen.prefixLines(String(code).trim(), ind);
    }
    return String(code).trim().split('\n').map(function (ln) {
      if (!ln) return '';
      return ln.indexOf(ind) === 0 ? ln : ind + ln;
    }).join('\n') + '\n';
  }

  function pushBodyLines(lines, body, indent) {
    if (!body || !String(body).trim()) return;
    var ind = indent != null && indent !== '' ? String(indent) : '';
    String(body).trim().split('\n').forEach(function (ln) {
      if (!ln.length) return;
      if (!ind) {
        lines.push(ln);
        return;
      }
      lines.push(ln.indexOf(ind) === 0 ? ln : ind + ln);
    });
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

  function activeProfile(board) {
    var profId = board && board.firmwareProfile;
    if (profId && global.BF_PROFILES && global.BF_PROFILES[profId]) {
      return global.BF_PROFILES[profId];
    }
    return null;
  }

  function collectDefinitions() {
    var defs = gen.definitions_ || {};
    var vals = [];
    Object.keys(defs).forEach(function (k) {
      var v = defs[k];
      if (v && vals.indexOf(v) < 0) vals.push(v);
    });
    return vals;
  }

  gen.workspaceToCode = function (workspace) {
    resetVarMap();
    gen.definitions_ = {};
    if (gen.resetTaskSeq) gen.resetTaskSeq();   // 每次生成前重置后台任务序号，避免函数名累加
    needsTime = false;
    needsMath = false;
    needsRandom = false;
    needsLine = false;
    gen.definitions_ = Object.create(null);

    var setupBody = '';
    var loopBody = '';
    workspace.getTopBlocks(true).forEach(function (b) {
      if (b.type === 'bf_car_setup') {
        setupBody += emitStatementChain(b, 'DO');
      } else if (b.type === 'bf_car_forever') {
        loopBody += gen.statementToCode(b, 'DO');
      } else if (!b.outputConnection) {
        try {
          var orphan = gen.blockToCode(b);
          if (typeof orphan === 'string' && orphan.trim()) {
            loopBody += indentBlock(orphan, gen.INDENT);
          }
        } catch (orphanErr) { /* 非语句块忽略 */ }
      }
    });

    var board = (global.BF && global.BF.currentBoard) || {};
    var prof = activeProfile(board);

    var lines = ['# BlockForge 生成 — MicroPython'];
    if (prof && prof.generator && prof.generator.headerLines) {
      prof.generator.headerLines.forEach(function (ln) { lines.push(ln); });
    } else {
      lines.push('from yugege_robot import YugegeRobot');
    }

    // Mixly 兼容：输出积木生成过程中收集的 import 语句（definitions_）
    if (gen.definitions_) {
      Object.keys(gen.definitions_).forEach(function (k) {
        lines.push(gen.definitions_[k]);
      });
    }

    if (needsMath) lines.push('import math');
    if (needsRandom) lines.push('import random');
    if (needsTime) lines.push('import time');
    if (needsLine) {
      lines.push('from line import LineFollower');
      lines.push('_bf_line = LineFollower()');
    }

    collectDefinitions().forEach(function (defLine) {
      if (defLine && lines.indexOf(defLine) < 0) lines.push(defLine);
    });

    lines.push('');
    if (prof && prof.generator && prof.generator.initCalls && prof.generator.initCalls.length) {
      prof.generator.initCalls.forEach(function (ln) { lines.push(ln); });
    } else {
      lines.push('robot = YugegeRobot()');
    }

    if (setupBody.trim()) {
      lines.push('');
      pushBodyLines(lines, setupBody, '');
    }

    lines.push('');
    var wrap = (prof && prof.generator && prof.generator.loopWrapper) || 'while True:';
    lines.push(wrap);
    if (loopBody.trim()) {
      pushBodyLines(lines, loopBody, gen.INDENT);
    } else {
      lines.push(gen.INDENT + 'pass');
    }

    return lines.join('\n') + '\n';
  };

  // —— Mixly 积木兼容层 ——
  gen.definitions_ = gen.definitions_ || {};
  gen.ORDER_ATOMIC = ATOMIC;
  gen.ORDER_NONE = NONE;
  gen.ORDER_ADDITIVE = ADDITIVE;
  gen.ORDER_MULTIPLICATIVE = MULTIPLICATIVE;
  gen.ORDER_RELATIONAL = RELATIONAL;
  gen.ORDER_EQUALITY = EQUALITY;
  gen.ORDER_LOGICAL_AND = LOGICAL_AND;
  gen.ORDER_LOGICAL_OR = LOGICAL_OR;
  gen.ORDER_UNARY_SIGN = UNARY;
  gen.ORDER_UNARY = UNARY;
  // Mixly 生成器代码通过 Blockly.Python 引用本生成器
  Blockly.Python = gen;

  global.BF = global.BF || {};
  global.BF.mpyGenerator = gen;
})(window);