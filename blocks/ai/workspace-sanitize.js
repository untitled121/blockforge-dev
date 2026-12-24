/**
 * 清洗 AI 生成的 Blockly JSON，避免非法 id / 断裂的 next 导致无法加载
 */
(function (global) {
  'use strict';

  var VALUE_INPUT_TYPES = {
    math_number: true,
    text: true,
    logic_boolean: true
  };

  /** 模型仍可能使用的旧 type → 当前积木 id */
  var TYPE_ALIASES = {
    bf_car_led_preset: 'bf_car_rgb_preset',
    bf_car_led_rgb: 'bf_car_set_rgb_color',
    bf_car_led_off: 'bf_car_rgb_preset',
    bf_car_all_stop: 'bf_car_mecanum_all_stop',
    bf_car_robot_init: 'bf_car_init',
    bf_car_init_main: 'bf_car_init',
    bf_car_any_key: 'bf_car_any_key_pressed',
    bf_car_wait_key: 'bf_car_wait_key_press',
    bf_car_beep: 'bf_car_play_tone',
    bf_car_tone_preset: 'bf_car_play_preset_tone',
    bf_car_battery: 'bf_car_get_battery_voltage',
    bf_car_skid_spin: 'bf_car_skid_spin_continuous',
    bf_car_motor_pct: 'bf_car_motor_run_open'
  };

  /** 实际是 dummy 上的 Field，模型常误写成 value inputs */
  var FIELD_FROM_INPUT = {
    bf_car_sleep_ms: 'MS'
  };

  function numFromValueBlock(b) {
    if (!b || typeof b !== 'object') return null;
    if (b.type === 'math_number' && b.fields && b.fields.NUM != null) {
      var n = Number(b.fields.NUM);
      return isNaN(n) ? null : n;
    }
    return null;
  }

  function numFromConnection(conn) {
    if (!conn || typeof conn !== 'object') return null;
    if (conn.shadow) {
      var ns = numFromValueBlock(conn.shadow);
      if (ns != null) return ns;
    }
    if (conn.block) {
      var nb = numFromValueBlock(conn.block);
      if (nb != null) return nb;
    }
    return null;
  }

  function hoistFieldFromInput(b, fieldName) {
    if (!b.inputs || !b.inputs[fieldName]) return;
    var val = numFromConnection(b.inputs[fieldName]);
    if (val == null) {
      delete b.inputs[fieldName];
      return;
    }
    b.fields = b.fields || {};
    b.fields[fieldName] = val;
    delete b.inputs[fieldName];
    if (b.inputs && !Object.keys(b.inputs).length) delete b.inputs;
  }

  function stripBlockMeta(b) {
    if (!b || typeof b !== 'object') return b;
    delete b.id;
    delete b.enabled;
    delete b.collapsed;
    delete b.deletable;
    delete b.movable;
    delete b.extraState;
    return b;
  }

  function isStmtBlock(b) {
    return b && b.type && !VALUE_INPUT_TYPES[b.type];
  }

  /** 把同级语句数组压成 next 链（模型常错写成数组） */
  function chainStatementBlocks(blocks) {
    if (!blocks || !blocks.length) return null;
    var head = null;
    var prev = null;
    blocks.forEach(function (raw) {
      var b = sanitizeBlock(raw);
      if (!b) return;
      if (!head) head = b;
      else if (prev) prev.next = { block: b };
      prev = b;
    });
    return head;
  }

  function sanitizeInputConnection(conn) {
    if (Array.isArray(conn)) {
      return { block: chainStatementBlocks(conn) };
    }
    if (!conn || typeof conn !== 'object') return conn;
    if (Array.isArray(conn.block)) {
      return { block: chainStatementBlocks(conn.block) };
    }
    /** 模型常把 DO 写成裸 block 对象，而非 { block: … } */
    if (conn.type && !conn.block && !conn.shadow && !conn.blocks) {
      return { block: sanitizeBlock(conn) };
    }
    if (conn.block) {
      conn.block = sanitizeBlock(conn.block);
    }
    if (conn.shadow) {
      conn.shadow = stripBlockMeta(conn.shadow);
    }
    if (conn.blocks && Array.isArray(conn.blocks)) {
      return { block: chainStatementBlocks(conn.blocks) };
    }
    return conn;
  }

  function isHatType(type) {
    return type === 'bf_car_setup' || type === 'bf_car_forever';
  }

  function chainTail(block) {
    var cur = block;
    while (cur && cur.next && cur.next.block) cur = cur.next.block;
    return cur;
  }

  function appendChain(head, extra) {
    if (!extra) return head;
    if (!head) return extra;
    chainTail(head).next = { block: extra };
    return head;
  }

  function getDoBlock(forever) {
    if (!forever || !forever.inputs || !forever.inputs.DO) return null;
    var c = forever.inputs.DO;
    return c && c.block ? c.block : null;
  }

  function setDoBlock(forever, head) {
    forever.inputs = forever.inputs || {};
    if (!head) {
      delete forever.inputs.DO;
      return;
    }
    forever.inputs.DO = { block: head };
  }

  /** 顶层散落语句并入 forever.DO；无 forever 时自动补上（AI 常漏帽子或并列写 statements） */
  function normalizeProgramLayout(tops) {
    var setup = null;
    var forever = null;
    var orphans = [];
    tops.forEach(function (b) {
      if (!b) return;
      if (b.type === 'bf_car_setup') setup = b;
      else if (b.type === 'bf_car_forever') forever = b;
      else orphans.push(b);
    });
    if (!forever) {
      forever = { type: 'bf_car_forever', x: 48, y: 48, inputs: {} };
    }
    var orphanChain = chainStatementBlocks(orphans.filter(isStmtBlock));
    var doHead = getDoBlock(forever);
    if (orphanChain) {
      setDoBlock(forever, appendChain(doHead, orphanChain));
    }
    var ordered = [];
    if (setup) ordered.push(setup);
    ordered.push(forever);
    return ordered;
  }

  function sanitizeBlock(b) {
    if (!b || typeof b !== 'object' || !b.type) return null;
    b = stripBlockMeta(b);

    if (TYPE_ALIASES[b.type]) {
      if (b.type === 'bf_car_led_off') {
        b.type = 'bf_car_rgb_preset';
        b.fields = b.fields || {};
        b.fields.COLOR = 'off';
      } else {
        b.type = TYPE_ALIASES[b.type];
      }
    }

    if (b.next) {
      if (b.next.block) {
        b.next.block = sanitizeBlock(b.next.block);
        if (!b.next.block) delete b.next;
      } else if (typeof b.next === 'object' && b.next.type) {
        b.next = { block: sanitizeBlock(b.next) };
      } else if (typeof b.next === 'string') {
        delete b.next;
      } else {
        delete b.next;
      }
    }

    if (b.inputs && typeof b.inputs === 'object') {
      Object.keys(b.inputs).forEach(function (key) {
        var fixed = sanitizeInputConnection(b.inputs[key]);
        if (fixed && fixed.block === null && !fixed.shadow) {
          delete b.inputs[key];
        } else {
          b.inputs[key] = fixed;
        }
      });
    }

    var hoistField = FIELD_FROM_INPUT[b.type];
    if (hoistField) hoistFieldFromInput(b, hoistField);

    return b;
  }

  function sanitizeWorkspace(workspace) {
    if (!workspace || !workspace.blocks) return workspace;
    var root = workspace.blocks;
    var list = root.blocks;
    if (!Array.isArray(list)) return workspace;

    var out = [];
    list.forEach(function (top) {
      var b = sanitizeBlock(top);
      if (b) out.push(b);
    });
    out = normalizeProgramLayout(out);

    return {
      blocks: {
        languageVersion: root.languageVersion != null ? root.languageVersion : 0,
        blocks: out
      }
    };
  }

  global.BF = global.BF || {};
  global.BF.aiWorkspaceSanitize = {
    sanitizeWorkspace: sanitizeWorkspace,
    sanitizeBlock: sanitizeBlock
  };
})(window);