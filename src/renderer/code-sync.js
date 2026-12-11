/**
 * 积木 ↔ 代码 同步策略（可单测的纯逻辑）
 *
 * 产品约定（无代码→积木）：
 * - 默认「积木→代码」自动同步；可选手动（仅「从积木刷新」时写入代码区）
 * - 用户手改代码后（codeDirty）禁止自动覆盖，直至「从积木刷新」或内容已与生成结果一致
 * - 上传：手改后以编辑器为准，否则以积木生成结果为准
 */
(function (global) {
  'use strict';

  /** 是否允许用积木生成的代码覆盖编辑器 */
  function canPushBlocksToEditor(state, force) {
    if (!state) return false;
    if (force) return true;
    if (state.codeSyncMode === 'manual') return false;
    if (state.codeDirty) return false;
    if (state.codeComposing) return false;
    return true;
  }

  /** 上传 / 编译 / 保存时采用的源码 */
  function resolveActiveCode(state, editorText, generatedText) {
    var ed = editorText != null ? String(editorText) : '';
    var gen = generatedText != null ? String(generatedText) : '';
    if (state && state.codeDirty) return ed;
    return gen;
  }

  /** 用户若在编辑器里改回与积木一致，可自动解除「手改」锁 */
  function shouldClearDirty(state, editorText, generatedText) {
    if (!state || !state.codeDirty) return false;
    return String(editorText) === String(generatedText);
  }

  var PROGRAMMATIC_ORIGINS = {
    setValue: true,
    initialSpan: true,
    '+sync': true,
    sync: true
  };

  /** CodeMirror beforeChange：仅用户编辑算手改 */
  function isUserEditorChange(origin) {
    return !PROGRAMMATIC_ORIGINS[origin];
  }

  global.BF = global.BF || {};
  global.BF.codeSync = {
    canPushBlocksToEditor: canPushBlocksToEditor,
    resolveActiveCode: resolveActiveCode,
    shouldClearDirty: shouldClearDirty,
    isUserEditorChange: isUserEditorChange
  };
})(typeof window !== 'undefined' ? window : globalThis);