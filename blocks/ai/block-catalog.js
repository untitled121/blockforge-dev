/**
 * 当前板卡可见积木说明书（供 AI prompt）
 */
(function (global) {
  'use strict';

  function registryMeta() {
    var reg = global.BF && global.BF.aiBlockRegistry;
    return (reg && reg.blockMeta) || {};
  }

  function collectTypesFromToolbox(toolboxJson) {
    var types = [];
    function walk(node) {
      if (!node) return;
      if (Array.isArray(node)) {
        node.forEach(walk);
        return;
      }
      if (node.kind === 'block' && node.type && types.indexOf(node.type) < 0) {
        types.push(node.type);
      }
      if (node.contents) walk(node.contents);
    }
    walk(toolboxJson);
    return types;
  }

  function buildCatalog(board) {
    if (!global.BF || !global.BF.buildToolbox) return { types: [], entries: [] };
    var toolbox = global.BF.buildToolbox(board);
    var types = collectTypesFromToolbox(toolbox.contents || toolbox);
    var gen = global.BF.mpyGenerator || global.BF.generator;
    var reg = (gen && gen.forBlock) || {};
    var BLOCK_META = registryMeta();
    var entries = types.map(function (type) {
      var meta = BLOCK_META[type] || {};
      return {
        type: type,
        hasGenerator: !!reg[type],
        role: meta.role || (type.indexOf('bf_car_') === 0 ? 'stmt' : 'stmt'),
        fields: meta.fields,
        inputs: meta.inputs,
        note: meta.note,
        required: meta.required
      };
    });
    return { types: types, entries: entries };
  }

  function formatCapabilities() {
    var reg = global.BF && global.BF.aiBlockRegistry;
    var caps = (reg && reg.platformCapabilities) || [];
    if (!caps.length) return '';
    var lines = ['【平台能力一览 — 先选能力再选积木】'];
    caps.forEach(function (c) {
      lines.push('- ' + c.id + ' | ' + c.title);
      lines.push('  python: ' + c.python);
      var bt = c.blockTypes || c.blocks;
      if (bt && bt.length) lines.push('  blocks: ' + bt.join(', '));
      lines.push('  requiresInit: ' + (c.requiresInit ? 'true' : 'false') + ' | ' + (c.note || ''));
    });
    return lines.join('\n');
  }

  function pythonHintForType(type) {
    var reg = global.BF && global.BF.aiBlockRegistry;
    var surface = (reg && reg.apiSurface) || [];
    for (var i = 0; i < surface.length; i++) {
      if (surface[i].type === type) return surface[i].python || '';
    }
    return '';
  }

  function formatCompact(board) {
    var capBlock = formatCapabilities();
    var cat = buildCatalog(board);
    var lines = [];
    if (capBlock) {
      lines.push(capBlock);
      lines.push('');
    }
    lines.push('【当前工具箱内积木（type → API）】');
    cat.entries.forEach(function (e) {
      var py = pythonHintForType(e.type);
      var s = e.type + ' [' + e.role + ']';
      if (py) s += ' => ' + py;
      if (!e.hasGenerator) s += ' NO_GENERATOR';
      if (e.fields) s += ' fields=' + e.fields.join(',');
      if (e.inputs) s += ' inputs=' + e.inputs.join(',');
      if (e.note) s += ' // ' + e.note;
      lines.push(s);
    });
    var reg = global.BF && global.BF.aiBlockRegistry;
    if (reg && reg.carBlockTypes) {
      lines.push('');
      lines.push('// 全部 bf_car_* type 共 ' + reg.carBlockTypes.length + '（完整列表见 block-registry.js）');
    }
    return lines.join('\n');
  }

  global.BF = global.BF || {};
  global.BF.aiBlockCatalog = {
    buildCatalog: buildCatalog,
    formatCompact: formatCompact
  };
})(window);