/**
 * 积木 type ↔ robot API（数据来自 ai/block-registry.js）
 */
(function (global) {
  'use strict';

  function registry() {
    return (global.BF && global.BF.aiBlockRegistry) || {};
  }

  function profileSkeleton(board) {
    var prof = null;
    if (board && board.firmwareProfile && global.BF_PROFILES) {
      prof = global.BF_PROFILES[board.firmwareProfile];
    }
    if (!prof || !prof.generator) {
      return {
        chassisKind: 'mecanum',
        header: ['from yugege_robot import YugegeRobot'],
        init: ['robot = YugegeRobot()'],
        loop: 'while True:'
      };
    }
    var g = prof.generator;
    return {
      chassisKind: prof.chassisKind || 'mecanum',
      header: g.headerLines || [],
      init: g.initCalls || [],
      loop: g.loopWrapper || 'while True:'
    };
  }

  function surfaceForBoard(board) {
    var rows = registry().apiSurface || [];
    var sk = profileSkeleton(board);
    return rows.filter(function (row) {
      if (!row.chassis) return true;
      if (row.chassis === 'mecanum' && sk.chassisKind === 'mecanum') return true;
      if (row.chassis === 'skid' && sk.chassisKind === 'skid') return true;
      if (row.chassis === 'diff' && sk.chassisKind === 'diff') return true;
      if (row.chassis === 'maze') return true;
      return false;
    });
  }

  function formatForPrompt(board) {
    return {
      programSkeleton: profileSkeleton(board),
      blocks: surfaceForBoard(board),
      allowedCarTypes: registry().carBlockTypes || []
    };
  }

  global.BF = global.BF || {};
  global.BF.aiApiSurface = {
    surfaceForBoard: surfaceForBoard,
    profileSkeleton: profileSkeleton,
    formatForPrompt: formatForPrompt
  };
})(window);