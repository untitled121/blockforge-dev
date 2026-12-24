/**
 * 中文口语 → 积木与库语义提示
 */
(function (global) {
  'use strict';

  var RECIPES = [
    { phrases: ['亮绿灯', '绿色灯', '绿灯', '板载RGB', '板载灯', '状态灯'], blocks: ['bf_car_rgb_preset'], note: '仅 forever+本块，禁止 bf_car_init' },
    { phrases: ['亮红灯', '红灯'], blocks: ['bf_car_rgb_preset'], fields: { COLOR: 'red' }, note: '禁止 bf_car_init' },
    { phrases: ['关灯', '熄灭'], blocks: ['bf_car_rgb_preset'], fields: { COLOR: 'off' } },
    { phrases: ['不调用库', '不用库', '裸机', 'neopixel'], blocks: [], note: '输出 JSON 字段 code（GPIO48 neopixel），勿用 yugege 积木' },
    { phrases: ['初始化底盘', '初始化电机', 'robot.init', '麦轮', '前进', '电机'], blocks: ['bf_car_init'], requiresBefore: [] },
    { phrases: ['前进', '往前走'], blocks: ['bf_car_mecanum_vector'], note: 'vy>0, vx=0, vw=0 + sleep' },
    { phrases: ['右移', '横移', '平移'], blocks: ['bf_car_mecanum_vector'], note: 'vx>0, vy=0, vw=0 + sleep' },
    { phrases: ['麦轮横移', '全向移动'], blocks: ['bf_car_mecanum_vector'], note: '仅 mecanum 底盘' },
    { phrases: ['原地转', '旋转', '自转'], blocks: ['bf_car_mecanum_spin', 'bf_car_mecanum_spin_continuous'], note: '滑移底盘用 bf_car_skid_spin_continuous' },
    { phrases: ['前进', '直走'], blocks: ['bf_car_skid_straight', 'bf_car_mecanum_vector', 'bf_car_diff_straight'], note: '按底盘选型' },
    { phrases: ['停车', '急停', '全部停止'], blocks: ['bf_car_mecanum_all_stop', 'bf_car_emergency_stop', 'bf_car_skid_stop', 'bf_car_diff_stop'] },
    { phrases: ['寻迹', '巡线', '五路灰度'], blocks: ['bf_car_line_init', 'bf_car_line_on'], requiresBefore: ['bf_car_line_init'] },
    { phrases: ['按键', '按钮'], blocks: ['bf_car_key_pressed', 'bf_car_any_key_pressed', 'bf_car_wait_key_press'] },
    { phrases: ['蜂鸣', '响声', '提示音'], blocks: ['bf_car_play_tone', 'bf_car_play_preset_tone'] },
    { phrases: ['延时', '等待', '暂停'], blocks: ['bf_car_sleep_ms'], valueHint: 'fields.MS 毫秒（5秒=5000）' },
    { phrases: ['电量', '电压'], blocks: ['bf_car_get_battery_voltage'] },
    { phrases: ['主循环', '重复执行', '一直运行'], blocks: ['bf_car_forever'], note: '必须有帽子块' },
    { phrases: ['如果', '判断'], blocks: ['controls_if', 'logic_compare'] },
    { phrases: ['循环次数'], blocks: ['controls_repeat_ext'] }
  ];

  function formatForPrompt() {
    return RECIPES;
  }

  global.BF = global.BF || {};
  global.BF.aiRecipeGlossary = {
    RECIPES: RECIPES,
    formatForPrompt: formatForPrompt
  };
})(window);