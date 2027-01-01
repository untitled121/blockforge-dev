/* Narrow inspection and edits over a serialized Blockly snapshot. */
(function (global) {
  'use strict';

  function walk(workspace) {
    var found = [];
    var roots = workspace && workspace.blocks && workspace.blocks.blocks;
    var queue = Array.isArray(roots) ? roots.slice().reverse() : [];
    while (queue.length) {
      var block = queue.pop();
      if (!block || !block.type) continue;
      found.push(block);
      if (block.next) queue.push(block.next.block);
      Object.values(block.inputs || {}).reverse().forEach(function (connection) {
        if (connection) queue.push(connection.block || connection.shadow);
      });
    }
    return found;
  }

  function fieldPreview(fields) {
    return Object.fromEntries(Object.entries(fields || {}).slice(0, 12).map(function (entry) {
      var value = entry[1];
      return [entry[0], typeof value === 'string' ? value.slice(0, 180) : value];
    }).filter(function (entry) {
      return ['number', 'string', 'boolean'].includes(typeof entry[1]);
    }));
  }

  function search(context, source, query, driver) {
    if (typeof query !== 'string' || !query.trim()) throw new Error('需要提供查询关键词');
    var terms = query.toLowerCase().trim().slice(0, 160).split(/\s+/).slice(0, 8);
    var entries;

    if (source === 'code') {
      entries = String(context.code || '').split(/\r?\n/).map(function (line, i) {
        return { line: i + 1, text: line.slice(0, 400) };
      });
    } else if (source === 'blocks') {
      entries = walk(JSON.parse(context.workspaceJson || '{}')).map(function (block) {
        return {
          id: block.id, type: block.type, fields: fieldPreview(block.fields),
          inputs: Object.fromEntries(Object.entries(block.inputs || {}).slice(0, 16).map(function (entry) {
            var connection = entry[1] || {};
            var child = connection.block || connection.shadow || {};
            return [entry[0], { type: child.type, fields: fieldPreview(child.fields) }];
          }))
        };
      });
    } else if (source === 'driver') {
      entries = (driver && driver.blocks || []).map(function (entry) {
        return { type: entry.type, api: entry.api, label: entry.label,
          tooltip: String(entry.tooltip || '').slice(0, 240), note: String(entry.agentNote || '').slice(0, 240) };
      });
    } else {
      throw new Error('未知检索范围');
    }

    var matches = [];
    entries.forEach(function (entry) {
      var candidate = JSON.stringify(entry).toLowerCase();
      var score = terms.reduce(function (count, term) { return count + Number(candidate.includes(term)); }, 0);
      if (score) matches.push({ entry: entry, score: score });
    });
    matches.sort(function (a, b) { return b.score - a.score; });
    return {
      source: source, totalMatches: matches.length,
      matches: matches.slice(0, 10).map(function (match) { return match.entry; })
    };
  }

  function patch(workspaceJson, edits, changes) {
    if (!Array.isArray(edits) || !edits.length || edits.length > 12) throw new Error('每次需要提供 1–12 项字段修改');
    var workspace = JSON.parse(workspaceJson || '{}');
    var blocks = new Map();
    walk(workspace).forEach(function (block) {
      if (block.id) blocks.set(block.id, block);
    });
    var touched = new Set();

    edits.forEach(function (edit) {
      if (!edit || typeof edit.blockId !== 'string' || typeof edit.field !== 'string' ||
          !['number', 'string', 'boolean'].includes(typeof edit.value) ||
          (typeof edit.value === 'number' && !Number.isFinite(edit.value)) ||
          (typeof edit.value === 'string' && edit.value.length > 2000) ||
          (edit.input != null && (typeof edit.input !== 'string' || !edit.input))) {
        throw new Error('字段修改需要指定积木 ID、字段名和有效的新值');
      }
      var block = blocks.get(edit.blockId);
      if (!block) throw new Error('当前快照找不到积木：' + edit.blockId);
      if (edit.input) {
        var connection = block.inputs && Object.hasOwn(block.inputs, edit.input) && block.inputs[edit.input];
        block = connection && (connection.block || connection.shadow);
      }
      if (!block || !block.fields || !Object.hasOwn(block.fields, edit.field) ||
          !['number', 'string', 'boolean'].includes(typeof block.fields[edit.field])) {
        throw new Error('目标没有可直接修改的序列化字段：' + (edit.input ? edit.input + '.' : '') + edit.field);
      }
      var key = JSON.stringify([block.id || edit.blockId, block.id ? null : edit.input || null, edit.field]);
      if (touched.has(key)) throw new Error('同一字段只能在一次草稿中修改一次');
      touched.add(key);
      if (changes) changes.push({
        type: block.type, field: edit.input ? edit.input + '.' + edit.field : edit.field,
        before: block.fields[edit.field], after: edit.value
      });
      block.fields[edit.field] = edit.value;
    });
    return workspace;
  }

  global.BF = global.BF || {};
  global.BF.aiWorkspace = { search: search, patch: patch };
})(globalThis);
