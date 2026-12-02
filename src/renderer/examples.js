/**
 * BlockForge - 内置示例库
 * ---------------------------------------------------------------
 * 用 Blockly 的 JSON 序列化格式描述（与 .bfproj 同构），
 * 不用手写 XML —— XML 的 next/statement 层级极容易写错，
 * 而 JSON 里 next 永远是块对象的一个字段，结构一目了然。
 *
 * 新增示例：往数组里加一项即可，主程序不用改。
 */
(function (global) {
  'use strict';

  function num(n) {
    return { shadow: { type: 'math_number', fields: { NUM: n } } };
  }

  function txt(s) {
    return { shadow: { type: 'text', fields: { TEXT: s } } };
  }

  function block(type, opts) {
    var b = { type: type };
    if (opts && opts.fields) b.fields = opts.fields;
    if (opts && opts.inputs) b.inputs = opts.inputs;
    if (opts && opts.next) b.next = { block: opts.next };
    if (opts && opts.x != null) { b.x = opts.x; b.y = opts.y; }
    return b;
  }

  /* ---------- 1. 板载 LED 闪烁 ---------- */

  var BLINK = {
    blocks: {
      languageVersion: 0,
      blocks: [
        block('bf_setup', {
          x: 48, y: 40,
          inputs: {
            DO: {
              block: block('bf_pin_mode', {
                fields: { PIN: '2', MODE: 'OUTPUT' },
                next: block('bf_serial_begin', { fields: { BAUD: '115200' } })
              })
            }
          }
        }),
        block('bf_loop', {
          x: 48, y: 260,
          inputs: {
            DO: {
              block: block('bf_digital_write', {
                fields: { PIN: '2', STATE: 'HIGH' },
                next: block('bf_delay', {
                  inputs: { MS: num(500) },
                  next: block('bf_digital_write', {
                    fields: { PIN: '2', STATE: 'LOW' },
                    next: block('bf_delay', {
                      inputs: { MS: num(500) },
                      next: block('bf_serial_print', {
                        fields: { NL: 'ln' },
                        inputs: { VALUE: txt('blink') }
                      })
                    })
                  })
                })
              })
            }
          }
        })
      ]
    }
  };

  /* ---------- 2. 串口绘图：把模拟量画成曲线 ---------- */

  var PLOT = {
    blocks: {
      languageVersion: 0,
      blocks: [
        block('bf_setup', {
          x: 48, y: 40,
          inputs: { DO: { block: block('bf_serial_begin', { fields: { BAUD: '115200' } }) } }
        }),
        block('bf_loop', {
          x: 48, y: 200,
          inputs: {
            DO: {
              block: block('bf_serial_plot', {
                fields: { LABEL: 'raw' },
                inputs: { VALUE: { block: block('bf_analog_read', { fields: { PIN: '34' } }) } },
                next: block('bf_delay', { inputs: { MS: num(200) } })
              })
            }
          }
        })
      ]
    }
  };

  /* ---------- 3. WiFi 上报 pH（HTTP POST） ---------- */

  var WIFI_PH = {
    blocks: {
      languageVersion: 0,
      blocks: [
        block('bf_setup', {
          x: 48, y: 40,
          inputs: {
            DO: {
              block: block('bf_wifi_connect', {
                fields: { SSID: 'line1-ap', PASS: 'sugar2026', TIMEOUT: 20 },
                next: block('bf_serial_begin', { fields: { BAUD: '115200' } })
              })
            }
          }
        }),
        block('bf_loop', {
          x: 48, y: 260,
          inputs: {
            DO: {
              block: block('controls_if', {
                inputs: {
                  IF0: { block: block('bf_wifi_connected') },
                  DO0: {
                    block: block('bf_serial_plot', {
                      fields: { LABEL: 'ph' },
                      inputs: {
                        VALUE: {
                          block: block('bf_constrain', {
                            fields: { LOW: 0, HIGH: 14 },
                            inputs: {
                              VALUE: {
                                block: block('bf_map', {
                                  fields: { FROM_LOW: 0, FROM_HIGH: 4095, TO_LOW: 0, TO_HIGH: 140 },
                                  inputs: { VALUE: { block: block('bf_analog_read', { fields: { PIN: '34' } }) } }
                                })
                              }
                            }
                          })
                        }
                      },
                      next: block('bf_http_post', {
                        inputs: {
                          URL: txt('http://10.0.0.5/api/ph'),
                          DATA: txt('ph=9.80')
                        },
                        next: block('bf_serial_print', {
                          fields: { NL: 'ln' },
                          inputs: { VALUE: { block: block('bf_http_code') } }
                        })
                      })
                    })
                  }
                },
                next: block('bf_delay', { inputs: { MS: num(2000) } })
              })
            }
          }
        })
      ]
    }
  };

  /* ---------- 4. MQTT 上报 pH（工业常用） ---------- */

  var MQTT_PH = {
    blocks: {
      languageVersion: 0,
      blocks: [
        block('bf_setup', {
          x: 48, y: 40,
          inputs: {
            DO: {
              block: block('bf_wifi_connect', {
                fields: { SSID: 'line1-ap', PASS: 'sugar2026', TIMEOUT: 20 },
                next: block('bf_mqtt_connect', {
                  fields: {
                    HOST: 'broker.emqx.io', PORT: 1883,
                    CLIENT: 'bf-line1-01', USER: '', PASS: ''
                  },
                  next: block('bf_mqtt_subscribe', {
                    inputs: { TOPIC: txt('factory/line1/cmd') }
                  })
                })
              })
            }
          }
        }),
        block('bf_loop', {
          x: 48, y: 520,
          inputs: {
            DO: {
              block: block('controls_if', {
                inputs: {
                  IF0: { block: block('bf_mqtt_connected') },
                  DO0: {
                    block: block('bf_mqtt_publish', {
                      inputs: {
                        TOPIC: txt('factory/line1/ph'),
                        PAYLOAD: txt('9.80')
                      }
                    })
                  }
                },
                next: block('bf_mqtt_loop', {
                  next: block('bf_serial_print', {
                    fields: { NL: 'ln' },
                    inputs: { VALUE: { block: block('bf_mqtt_payload') } }
                  })
                })
              })
            }
          }
        })
      ]
    }
  };

  global.BF_EXAMPLES = [
    {
      id: 'blink',
      name: '板载 LED 闪烁',
      board: 'esp32-devkit',
      note: '最小闭环：配置引脚 → 高低电平交替 → 串口打印。',
      workspace: BLINK
    },
    {
      id: 'plot',
      name: '串口绘图（模拟量）',
      board: 'esp32-devkit',
      note: '把 GPIO34 的模拟量按 "raw:数值" 格式输出，可用串口绘图工具看曲线。',
      workspace: PLOT
    },
    {
      id: 'wifi-ph',
      name: 'WiFi 上报 pH（HTTP）',
      board: 'esp32-devkit',
      note: '连 WiFi 后把 pH 读数 POST 到服务器，并打印返回状态码。把地址改成你自己的。',
      workspace: WIFI_PH
    },
    {
      id: 'mqtt-ph',
      name: 'MQTT 上报 pH',
      board: 'esp32-devkit',
      note: '连公共 broker，每轮把 pH 发布到 factory/line1/ph，同时订阅控制指令主题。',
      workspace: MQTT_PH
    }
  ];
})(window);
