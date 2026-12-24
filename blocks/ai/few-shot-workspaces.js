/**
 * AI few-shot：完整 Blockly serialization workspace 范例
 */
(function (global) {
  'use strict';

  global.BF_AI_FEW_SHOTS = [
    {
      id: 'led-green-forever',
      title: '重复执行 + 亮绿灯',
      workspace: {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'bf_car_forever',
              x: 48,
              y: 48,
              inputs: {
                DO: {
                  block: {
                    type: 'bf_car_rgb_preset',
                    fields: { COLOR: 'green' }
                  }
                }
              }
            }
          ]
        }
      }
    },
    {
      id: 'setup-init-forever-spin',
      title: '初始化底盘 + 循环内旋转',
      workspace: {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'bf_car_setup',
              x: 40,
              y: 40,
              inputs: {
                DO: {
                  block: {
                    type: 'bf_car_init',
                    fields: { CHASSIS_TYPE: 'mecanum', DRIVER_CHIP: 'at8236', I2C_ID: '0' },
                    inputs: {
                      SDA: { shadow: { type: 'math_number', fields: { NUM: 20 } } },
                      SCL: { shadow: { type: 'math_number', fields: { NUM: 19 } } }
                    }
                  }
                }
              }
            },
            {
              type: 'bf_car_forever',
              x: 40,
              y: 160,
              inputs: {
                DO: {
                  block: {
                    type: 'bf_car_mecanum_spin_continuous',
                    fields: { DIR: '1' },
                    inputs: {
                      SPEED: { shadow: { type: 'math_number', fields: { NUM: 40 } } }
                    },
                    next: {
                      block: {
                        type: 'bf_car_sleep_ms',
                        fields: { MS: 200 }
                      }
                    }
                  }
                }
              }
            }
          ]
        }
      }
    },
    {
      id: 'init-forever-forward-strafe-stop',
      title: '初始化 + 前进 + 右移 + 停车（next 链）',
      workspace: {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'bf_car_setup',
              x: 32,
              y: 32,
              inputs: {
                DO: {
                  block: {
                    type: 'bf_car_init',
                    fields: { CHASSIS_TYPE: 'mecanum', DRIVER_CHIP: 'at8236', I2C_ID: '0' },
                    inputs: {
                      SDA: { shadow: { type: 'math_number', fields: { NUM: 20 } } },
                      SCL: { shadow: { type: 'math_number', fields: { NUM: 19 } } }
                    }
                  }
                }
              }
            },
            {
              type: 'bf_car_forever',
              x: 32,
              y: 140,
              inputs: {
                DO: {
                  block: {
                    type: 'bf_car_mecanum_vector',
                    inputs: {
                      VY: { shadow: { type: 'math_number', fields: { NUM: 40 } } },
                      VX: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
                      VW: { shadow: { type: 'math_number', fields: { NUM: 0 } } }
                    },
                    next: {
                      block: {
                        type: 'bf_car_sleep_ms',
                        fields: { MS: 800 },
                        next: {
                          block: {
                            type: 'bf_car_mecanum_vector',
                            inputs: {
                              VY: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
                              VX: { shadow: { type: 'math_number', fields: { NUM: 40 } } },
                              VW: { shadow: { type: 'math_number', fields: { NUM: 0 } } }
                            },
                            next: {
                              block: {
                                type: 'bf_car_sleep_ms',
                                fields: { MS: 800 },
                                next: { block: { type: 'bf_car_mecanum_all_stop' } }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          ]
        }
      }
    }
  ];
})(window);