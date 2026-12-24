/**
 * 竞赛小车 — 左侧工具箱（扁平：程序/逻辑 与 硬件 SDK 同一层级，避免「一个大类 + 割裂的通用积木」）
 */
(function (global) {
  'use strict';

  function blk(type) {
    return { kind: 'block', type: type };
  }

  function cat(name, colour, contents, cssRow) {
    var c = { kind: 'category', name: name, colour: colour, contents: contents };
    if (cssRow) c.cssConfig = { row: cssRow };
    return c;
  }

  function programCategory() {
    return cat('程序结构', '#0f9d9d', [
      blk('bf_car_setup'),
      blk('bf_car_forever'),
      blk('bf_car_sleep_ms')
    ], 'blocklyTreeRow bf-cat-car_structure');
  }

  function lineCategory() {
    return cat('寻迹传感器', '#27ae60', [
      blk('bf_car_line_init'),
      blk('bf_car_line_on'),
      blk('bf_car_line_cross'),
      blk('bf_car_line_error'),
      blk('bf_car_line_mask')
    ], 'blocklyTreeRow bf-cat-car_line');
  }

  function commonCategories(board) {
    var common = global.BF.allCategories || {};
    return ['control', 'logic', 'math', 'text', 'variables'].map(function (k) {
      return common[k];
    }).filter(Boolean);
  }

  function buildCarToolbox(board) {
    var contents = [programCategory()]
      .concat(commonCategories(board))
      .concat([lineCategory()]);

    if (global.BF.buildCarSdkCategoryNodes) {
      contents = contents.concat(global.BF.buildCarSdkCategoryNodes());
    }

    return { kind: 'categoryToolbox', contents: contents };
  }

  global.BF = global.BF || {};
  global.BF.buildCarToolbox = buildCarToolbox;
})(window);