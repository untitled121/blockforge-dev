/**
 * 组装发往外部 API 的消息
 */
(function (global) {
  'use strict';

  function fewShotsForPrompt() {
    var list = global.BF_AI_FEW_SHOTS || [];
    return list.slice(0, 3);
  }

  function buildCarRules() {
    return [
      '- 用积木时须有 bf_car_forever（主循环）；可选 bf_car_setup。',
      '- 仅「板载 RGB / 亮灯 / set_preset」：用 bf_car_forever + bf_car_rgb_preset 即可，**禁止** bf_car_init（init 会跑 IMU/底盘，与亮灯无关且易卡住）。',
      '- 仅当用户明确要电机/麦轮/寻迹/迷宫时，才在 bf_car_setup 里放 bf_car_init。',
      '- 用户写「不调用库」「裸机」「neopixel」「不用 yugege」：不要生成 yugege 积木；只输出 JSON：{"summary":"…","code":"完整 main.py 源码"}，code 用 machine+neopixel，板载灯 GPIO48。',
      '- 语句块用 inputs.DO.block 嵌套；同一链上多个语句用 block.next.block 串联，不要写 id，不要并列多个 DO。',
      '- 麦轮速度用 shadow math_number 挂在 inputs.VY/VX/VW；延时块 bf_car_sleep_ms 用 fields:{ MS: 5000 }（毫秒，勿写 inputs.MS）。',
      '- bf_car_mecanum_vector：前进 vy>0 vx=0；右移 vx>0 vy=0；停车用 bf_car_mecanum_all_stop 或 bf_car_emergency_stop。',
      '- 禁止捏造未在 catalog 中的 type；字段枚举必须符合 api-surface。',
      '- 麦轮底盘用 bf_car_mecanum_*；寻迹前要有 bf_car_line_init。',
      '- 一次性动作链放进 bf_car_setup，初始化 → 动作 → 停车。bf_car_forever 留给空闲等待，不能再次启动整套动作。',
      '- bf_car_mecanum_spin 是相对定角。ANGLE/SPEED 使用 math_number 输入，fields.CLOSED 取字符串 "True" 或 "False"。多圈用同向的相对定角分段，每段最多 180°，例如两圈可用同向四段 180°。bf_car_spin_to_angle 是绝对航向，不能用一个 720° 表示累计两圈。',
      '- 直行指定秒数时用 bf_car_mecanum_vector + bf_car_sleep_ms，先停车，再进入转向。未明确要求反复执行的有限动作默认一次，结束停车；给出可试跑的草稿，实机精度要另外验证。',
      '- 程序尽量紧凑：整条 forever 链不宜超过 12 个语句块；秒数用 sleep_ms，勿输出冗长注释。',
    ].join('\n');
  }

  function buildSystemPrompt(board) {
    var catalog = global.BF.aiBlockCatalog ? global.BF.aiBlockCatalog.formatCompact(board) : '';
    var driverDoc =
      global.BF.aiDriverManifest && global.BF.aiDriverManifest.formatForPrompt
        ? global.BF.aiDriverManifest.formatForPrompt()
        : '';
    var api = global.BF.aiApiSurface ? global.BF.aiApiSurface.formatForPrompt(board) : {};
    var recipes = global.BF.aiRecipeGlossary ? global.BF.aiRecipeGlossary.formatForPrompt() : [];
    var shots = fewShotsForPrompt();

    return [
      '你是奇趣工坊的编程助手。用户用中文描述 ESP32-S3 竞赛小车（MicroPython）需求。',
      '你只能使用下方列出的积木 type，通过 Blockly serialization JSON 搭程序。',
      '不要直接输出最终 Python 源码作为主结果；Python 由 IDE 生成器从积木导出。',
      '【极其重要】回复内容必须是且仅是 1 个合法 JSON 对象：不要用 ``` 代码块，不要在 JSON 前后写任何说明、问候或 Markdown。',
      'summary 字段写在 JSON 内部，不要写在外面。',
      '',
      '输出 schema：',
      '积木：{"summary":"一句中文","workspace":{"blocks":{"languageVersion":0,"blocks":[...]}}}',
      '裸机：{"summary":"一句中文","code":"完整 MicroPython 源码字符串"}',
      '',
      '规则：',
      buildCarRules(),
      '',
      '程序骨架（生成器会添加）：',
      JSON.stringify(api.programSkeleton || {}, null, 0),
      '',
      '【必读】先根据「平台能力」选型，再选积木；板载 RGB 与灯环、底盘 init 不可混用规则见能力表。',
      '',
      '驱动类契约节选（与 blocks/agent/driver-api.manifest.json 同源）：',
      driverDoc,
      '',
      '积木 catalog（当前板卡，含能力表 + type→API）：',
      catalog,
      '',
      '积木 ↔ 库 API：',
      JSON.stringify(api.blocks || [], null, 0),
      '',
      '中文意图提示：',
      JSON.stringify(recipes, null, 0),
      '',
      '范例 workspace（模仿结构与嵌套，勿照抄无关逻辑）：',
      JSON.stringify(shots.map(function (s) { return { title: s.title, workspace: s.workspace }; }), null, 0)
    ].join('\n');
  }

  function buildUserPrompt(text, editorContext) {
    var parts = [String(text || '').trim()];
    if (editorContext) {
      if (editorContext.blockTypes && editorContext.blockTypes.length) {
        parts.push('\n【当前画布已有积木 type】\n' + editorContext.blockTypes.join(', '));
      }
      if (editorContext.codeSnippet) {
        parts.push('\n【当前生成代码节选】\n' + editorContext.codeSnippet);
      }
    }
    parts.push('\n\n请直接输出一个 JSON 对象（含 summary 与 workspace），不要其它文字。');
    return parts.join('');
  }

  function buildMessages(board, userText, editorContext, history) {
    var messages = [{ role: 'system', content: buildSystemPrompt(board) }];
    (history || []).forEach(function (m) {
      if (m.role === 'user' || m.role === 'assistant') {
        messages.push({ role: m.role, content: m.content });
      }
    });
    messages.push({ role: 'user', content: buildUserPrompt(userText, editorContext) });
    return messages;
  }

  function buildTruncateRepairPrompt(parseError) {
    return [
      '上次 JSON 输出太长被截断。请用**更少积木**实现同一逻辑（合并步骤、少用嵌套），',
      '若与「仅亮板载灯」相关：勿加 bf_car_init；若与运动相关：保留 setup+init+forever+停车。',
      '只输出完整 JSON，确保以 } 结尾。错误：' + (parseError || '')
    ].join('\n');
  }

  function buildParseRepairPrompt(parseError, badReplySnippet) {
    return [
      '你上一条回复无法被解析为积木 JSON。请忽略格式问题，重新回答。',
      '错误：' + (parseError || '解析失败'),
      '上一条回复节选：',
      String(badReplySnippet || '').slice(0, 1200),
      '',
      '现在请只输出一个 JSON 对象，结构：',
      '{"summary":"一句中文","workspace":{"blocks":{"languageVersion":0,"blocks":[...]}}}',
      '不要 Markdown，不要代码块围栏，不要 JSON 以外的任何字符。'
    ].join('\n');
  }

  function buildRepairUserPrompt(errorsText, previousSummary) {
    return [
      '上一次生成的 workspace 无法通过校验，请修正后重新输出完整 JSON。',
      previousSummary ? '原意：' + previousSummary : '',
      '错误信息：',
      errorsText
    ].join('\n');
  }

  global.BF = global.BF || {};
  global.BF.aiPrompt = {
    buildSystemPrompt: buildSystemPrompt,
    buildCarRules: buildCarRules,
    buildMessages: buildMessages,
    buildRepairUserPrompt: buildRepairUserPrompt,
    buildParseRepairPrompt: buildParseRepairPrompt,
    buildTruncateRepairPrompt: buildTruncateRepairPrompt
  };
})(window);