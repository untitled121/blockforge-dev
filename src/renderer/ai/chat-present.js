/**
 * AI 对话展示：不把整段 JSON 塞进聊天气泡
 */
(function (global) {
  'use strict';

  var LABELS = {
    bf_car_setup: '启动时执行一次',
    bf_car_forever: '重复执行',
    bf_car_init: '主初始化底盘',
    bf_car_mecanum_vector: '麦轮移动',
    bf_car_mecanum_spin: '麦轮定角自转',
    bf_car_mecanum_spin_continuous: '麦轮持续自转',
    bf_car_mecanum_all_stop: '麦轮停车',
    bf_car_emergency_stop: '急停',
    bf_car_skid_straight: '滑移直行',
    bf_car_skid_spin_continuous: '滑移持续自转',
    bf_car_sleep_ms: '延时',
    bf_car_rgb_preset: '板载彩灯预设',
    bf_car_line_init: '初始化寻迹',
    bf_car_line_on: '寻迹探头状态'
  };

  function readNum(block, inputKey, fieldKey) {
    if (!block) return null;
    if (block.fields && block.fields[fieldKey] != null) {
      var fv = Number(block.fields[fieldKey]);
      return isNaN(fv) ? null : fv;
    }
    var inp = block.inputs && block.inputs[inputKey];
    if (!inp) return null;
    function fromB(b) {
      if (!b || !b.fields || b.fields.NUM == null) return null;
      var n = Number(b.fields.NUM);
      return isNaN(n) ? null : n;
    }
    var n = fromB(inp.shadow) || fromB(inp.block);
    return n;
  }

  function formatDuration(ms) {
    if (ms == null || isNaN(ms)) return '';
    if (ms >= 1000 && ms % 1000 === 0) return (ms / 1000) + ' 秒';
    if (ms >= 1000) return (ms / 1000).toFixed(1).replace(/\.0$/, '') + ' 秒';
    return ms + ' 毫秒';
  }

  function describeMovement(block) {
    var vy = readNum(block, 'VY', 'VY') || 0;
    var vx = readNum(block, 'VX', 'VX') || 0;
    var vw = readNum(block, 'VW', 'VW') || 0;
    var parts = [];
    if (vy > 0) parts.push('前进');
    else if (vy < 0) parts.push('后退');
    if (vx > 0) parts.push('右移');
    else if (vx < 0) parts.push('左移');
    if (vw > 0) parts.push('逆时针旋转');
    else if (vw < 0) parts.push('顺时针旋转');
    if (!parts.length) return '麦轮移动';
    return parts.join('、');
  }

  function describeSpin(block) {
    var dir = block.fields && block.fields.DIR;
    var turn = dir === '1' || dir === 1 ? '顺时针' : dir === '-1' || dir === -1 ? '逆时针' : '旋转';
    return '原地' + turn;
  }

  function describeBlock(block) {
    if (!block || !block.type) return '';
    switch (block.type) {
      case 'bf_car_sleep_ms': {
        var ms = readNum(block, 'MS', 'MS');
        return ms != null ? '等待 ' + formatDuration(ms) : '等待一段时间';
      }
      case 'bf_car_mecanum_vector':
        return describeMovement(block);
      case 'bf_car_mecanum_spin':
      case 'bf_car_mecanum_spin_continuous':
      case 'bf_car_skid_spin_continuous':
        return describeSpin(block);
      case 'bf_car_mecanum_all_stop':
      case 'bf_car_emergency_stop':
      case 'bf_car_skid_stop':
      case 'bf_car_diff_stop':
        return LABELS[block.type] || '停车';
      case 'bf_car_rgb_preset': {
        var c = block.fields && block.fields.COLOR;
        return c ? '彩灯：' + c : LABELS.bf_car_rgb_preset;
      }
      default:
        return LABELS[block.type] || block.type;
    }
  }

  function walkChain(block, lines, depth) {
    depth = depth || 0;
    while (block) {
      if (block.type === 'bf_car_setup' || block.type === 'bf_car_forever') {
        var inner = block.inputs && block.inputs.DO && block.inputs.DO.block;
        if (inner) walkChain(inner, lines, depth);
        break;
      }
      var line = describeBlock(block);
      if (line) lines.push(line);
      block = block.next && block.next.block;
    }
  }

  function describeWorkspace(workspace) {
    var lines = [];
    var list = workspace && workspace.blocks && workspace.blocks.blocks;
    if (!Array.isArray(list)) return lines;
    list.forEach(function (top) {
      walkChain(top, lines, 0);
    });
    return lines;
  }

  function countBlocks(workspace) {
    var n = 0;
    function visit(b) {
      if (!b || typeof b !== 'object') return;
      if (b.type) n++;
      if (b.inputs && typeof b.inputs === 'object') {
        Object.keys(b.inputs).forEach(function (k) {
          var c = b.inputs[k];
          if (c && c.block) visit(c.block);
        });
      }
      if (b.next && b.next.block) visit(b.next.block);
    }
    var list = workspace && workspace.blocks && workspace.blocks.blocks;
    if (Array.isArray(list)) list.forEach(visit);
    return n;
  }

  global.BF = global.BF || {};
  global.BF.aiChatPresent = {
    describeWorkspace: describeWorkspace,
    countBlocks: countBlocks,
    describeBlock: describeBlock
  };
})(window);