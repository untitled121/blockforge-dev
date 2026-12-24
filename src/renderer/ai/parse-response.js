/**
 * 解析模型返回的 workspace JSON
 */
(function (global) {
  'use strict';

  function stripNoise(s) {
    return String(s || '')
      .replace(/^\uFEFF/, '')
      .replace(/\u201c|\u201d/g, '"')
      .replace(/\u2018|\u2019/g, "'")
      .trim();
  }

  function tryParseJson(str) {
    try {
      return JSON.parse(str);
    } catch (e) {
      return null;
    }
  }

  /** 收集文本中所有可解析的顶层 JSON 对象（模型常在 JSON 外混说明，或先输出小对象再输出完整对象） */
  function collectBalancedObjects(s) {
    var out = [];
    var start = s.indexOf('{');
    while (start >= 0) {
      var depth = 0;
      var inStr = false;
      var esc = false;
      for (var i = start; i < s.length; i++) {
        var ch = s[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === '\\') esc = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') { inStr = true; continue; }
        if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) {
            var chunk = s.slice(start, i + 1);
            var obj = tryParseJson(chunk);
            if (obj && typeof obj === 'object') out.push(obj);
            break;
          }
        }
      }
      start = s.indexOf('{', start + 1);
    }
    return out;
  }

  function parseBalancedObject(s) {
    var all = collectBalancedObjects(s);
    if (!all.length) return null;
    return pickBestPayload(all);
  }

  function blockListLength(ws) {
    if (!ws || !ws.blocks) return 0;
    if (Array.isArray(ws.blocks.blocks)) return ws.blocks.blocks.length;
    return 0;
  }

  function scorePayloadObject(obj) {
    if (!obj || typeof obj !== 'object') return -1;
    var norm = normalizeWorkspacePayload(obj);
    if (norm && norm.mode === 'raw' && norm.code) {
      return 1000 + norm.code.length;
    }
    if (!norm || !workspaceHasBlockList(norm.workspace)) return -1;
    var n = blockListLength(norm.workspace);
    var summaryBonus = obj.summary ? 1 : 0;
    return n * 10 + summaryBonus;
  }

  function pickBestPayload(candidates) {
    var best = null;
    var bestScore = -1;
    (candidates || []).forEach(function (obj) {
      var sc = scorePayloadObject(obj);
      if (sc > bestScore) {
        bestScore = sc;
        best = obj;
      }
    });
    return best;
  }

  function extractJsonObject(text) {
    var s = stripNoise(text);
    if (!s) return null;

    var direct = tryParseJson(s);
    if (direct) {
      if (scorePayloadObject(direct) >= 0) return direct;
    }

    var collected = [];

    var re = /```(?:json)?\s*([\s\S]*?)```/gi;
    var m;
    while ((m = re.exec(s))) {
      var inner = stripNoise(m[1]);
      collected = collected.concat(collectBalancedObjects(inner));
      var one = tryParseJson(inner);
      if (one) collected.push(one);
    }

    collected = collected.concat(collectBalancedObjects(s));
    if (direct) collected.push(direct);

    var picked = pickBestPayload(collected);
    if (picked) return picked;

    return direct || collectBalancedObjects(s)[0] || null;
  }

  function asBlockArray(val) {
    if (Array.isArray(val)) return val;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if (Array.isArray(val.blocks)) return val.blocks;
    }
    return null;
  }

  function wrapBlocksNode(ws) {
    if (!ws) return null;

    if (Array.isArray(ws)) {
      return { blocks: { languageVersion: 0, blocks: ws } };
    }

    if (typeof ws === 'string') {
      var inner = tryParseJson(ws) || extractJsonObject(ws);
      if (inner) return wrapBlocksNode(inner);
      return null;
    }

    if (ws.languageVersion != null && Array.isArray(ws.blocks)) {
      return { blocks: { languageVersion: ws.languageVersion, blocks: ws.blocks } };
    }

    var list = asBlockArray(ws.blocks);
    if (list) {
      return {
        blocks: {
          languageVersion: ws.languageVersion != null ? ws.languageVersion : 0,
          blocks: list
        }
      };
    }

    if (Array.isArray(ws.block)) {
      return { blocks: { languageVersion: 0, blocks: ws.block } };
    }

    if (typeof ws.blocks === 'object' && ws.blocks) {
      var innerNode = ws.blocks;
      if (Array.isArray(innerNode.blocks)) {
        return {
          blocks: {
            languageVersion: innerNode.languageVersion != null ? innerNode.languageVersion : 0,
            blocks: innerNode.blocks
          }
        };
      }
      if (Array.isArray(innerNode.block)) {
        return {
          blocks: {
            languageVersion: innerNode.languageVersion != null ? innerNode.languageVersion : 0,
            blocks: innerNode.block
          }
        };
      }
    }

    return null;
  }

  function normalizeWorkspacePayload(obj) {
    if (!obj || typeof obj !== 'object') return null;
    var summary = obj.summary || obj.title || obj.description || '';

    if (typeof obj.code === 'string' && obj.code.trim()) {
      return {
        summary: summary,
        code: obj.code.trim(),
        mode: 'raw'
      };
    }

    var ws = obj.workspace;
    if (typeof ws === 'string') {
      ws = tryParseJson(ws) || extractJsonObject(ws);
    }
    if (Array.isArray(ws)) {
      ws = { blocks: ws };
    }
    if (!ws && obj.blockly) ws = obj.blockly;
    if (!ws && obj.blocks) ws = obj;

    if (!ws) return null;
    var workspace = wrapBlocksNode(ws);
    if (!workspace) return null;
    return { summary: summary, workspace: workspace };
  }

  function workspaceHasBlockList(workspace) {
    if (!workspace || !workspace.blocks) return false;
    return Array.isArray(workspace.blocks.blocks);
  }

  function looksTruncated(raw) {
    var t = stripNoise(raw);
    if (!t) return false;
    if (!t.endsWith('}') && !t.endsWith(']')) return true;
    if (t.length > 200 && (t.match(/"type"\s*:/g) || []).length >= 2) {
      var tail = t.slice(-80);
      if (/,"type":"[^"]*$/.test(tail) || /"bf_ca[^"]*$/.test(tail)) return true;
    }
    return false;
  }

  function parseAssistantContent(text) {
    var raw = stripNoise(text);
    if (!raw) {
      return { ok: false, error: '模型返回为空', raw: '' };
    }

    var truncated = looksTruncated(raw);
    var json = extractJsonObject(raw);
    if (!json) {
      return {
        ok: false,
        error: truncated ? '回复被截断，请缩短描述' : '未能解析 JSON',
        raw: raw.slice(0, 500),
        truncated: truncated
      };
    }

    var norm = normalizeWorkspacePayload(json);
    if (norm && norm.mode === 'raw' && norm.code) {
      return {
        ok: true,
        summary: norm.summary,
        code: norm.code,
        mode: 'raw',
        raw: raw.slice(0, 500)
      };
    }
    if (!norm || !workspaceHasBlockList(norm.workspace)) {
      var hasSummaryOnly = json.summary && !json.workspace && !json.blocks;
      return {
        ok: false,
        error: truncated || looksTruncated(raw)
          ? '回复不完整'
          : (hasSummaryOnly ? '缺少积木数据' : 'JSON 格式无效'),
        raw: raw.slice(0, 500),
        truncated: truncated || looksTruncated(raw)
      };
    }

    var workspace = norm.workspace;
    if (global.BF.aiWorkspaceSanitize && global.BF.aiWorkspaceSanitize.sanitizeWorkspace) {
      workspace = global.BF.aiWorkspaceSanitize.sanitizeWorkspace(workspace);
    }

    if (!workspaceHasBlockList(workspace)) {
      return {
        ok: false,
        error: '清洗后 workspace 无有效积木',
        raw: raw.slice(0, 500),
        truncated: false
      };
    }

    return {
      ok: true,
      summary: norm.summary || '',
      workspace: workspace
    };
  }

  global.BF = global.BF || {};
  global.BF.aiParseResponse = {
    extractJsonObject: extractJsonObject,
    parseAssistantContent: parseAssistantContent,
    looksTruncated: looksTruncated,
    normalizeWorkspacePayload: normalizeWorkspacePayload
  };
})(window);