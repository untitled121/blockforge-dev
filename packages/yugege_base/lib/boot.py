# -*- coding: utf-8 -*-
"""
boot.py —— yugege v2.0 上电/复位安全初始化 (< 20ms)
========================================================================
在每次冷启动、硬件复位或软复位时于 main.py 之前最优先执行：
  1. 熄灭板载 WS2812 RGB（默认 GPIO 48），防止单总线毛刺随机亮灯；
  2. 将蜂鸣器引脚（默认 GPIO 14）拉低静默；
  3. 对无冲突电机控制脚（GPIO 4, 5, 6, 10, 11, 15, 16, 17）强制输出低电平 0，
     覆盖 AT8236 (M1/M3/M4) 与 DRV8837 (L/R 00 滑行停机)，杜绝上电/复位疯转；
  4. 按运行期显式保存的 boot_cfg.json 保守处理复用脚：
     - 未生成配置时（safe）：仅对复用脚 GPIO 3/8 启用弱下拉，不强拉 I2C(1/2/8/9) 与灯环(21)；
     - at8236 模式：额外拉低配置的电机引脚；
     - drv8837 模式：保持 I2C0(1/2) 与 I2C1(8/9) 高阻，不对抗外部上拉；
     - 若配置过 ring_pin/ring_leds 或 color_led_pin，同步熄灭。
注意：boot.py 不加载任何业务标定 JSON，也不预先占用用户运行期的 GPIO_GUARD。
"""

import gc

try:
    import ujson as json
except ImportError:
    import json

try:
    from machine import Pin, PWM
    _HAS_MACHINE = True
except ImportError:
    Pin = None
    PWM = None
    _HAS_MACHINE = False

try:
    import neopixel
except ImportError:
    neopixel = None

BOOT_CFG_FILE = "boot_cfg.json"
ONBOARD_RGB_PIN = 48
BUZZER_PIN = 14
SAFE_MOTOR_PINS = (4, 5, 6, 10, 11, 15, 16, 17)
AT8236_MOTOR_PINS = (10, 11, 8, 3, 15, 16, 4, 5)
DRV8837_MOTOR_PINS = (5, 6, 16, 17)
SHARED_PULLDOWN_PINS = (3, 8)


def _load_boot_cfg(cfg_path=BOOT_CFG_FILE):
    try:
        with open(cfg_path, "r") as f:
            data = json.load(f)
        if isinstance(data, dict):
            return data
    except Exception:
        pass
    return {}


def save_boot_cfg(payload, cfg_path=BOOT_CFG_FILE):
    """由上层显式保存安全启动硬件描述文件（仅存引脚清单，不存业务标定）。"""
    if not isinstance(payload, dict):
        raise ValueError("boot_cfg payload 必须为 dict")
    with open(cfg_path, "w") as f:
        json.dump(payload, f)
    return True


def _safe_pin_low(pin_num, pin_cls=None, pwm_cls=None):
    p_cls = pin_cls or Pin
    w_cls = pwm_cls if pwm_cls is not None else PWM
    if p_cls is None or pin_num is None:
        return
    pin_id = int(pin_num)
    if w_cls is not None:
        try:
            w = w_cls(p_cls(pin_id))
            w.deinit()
        except Exception:
            pass
    try:
        p = p_cls(pin_id, p_cls.OUT)
        p.value(0)
    except Exception:
        pass


def _safe_pin_pulldown(pin_num, pin_cls=None):
    p_cls = pin_cls or Pin
    if p_cls is None or pin_num is None:
        return
    try:
        pd = getattr(p_cls, "PULL_DOWN", None)
        if pd is not None:
            p_cls(int(pin_num), p_cls.IN, pd)
        else:
            p_cls(int(pin_num), p_cls.IN)
    except Exception:
        pass


def _clear_neopixel(pin_num, count=1, pin_cls=None, np_mod=None):
    p_cls = pin_cls or Pin
    np_lib = np_mod or neopixel
    if p_cls is None or np_lib is None or pin_num is None or int(count) <= 0:
        return
    try:
        n = int(count)
        np = np_lib.NeoPixel(p_cls(int(pin_num)), n)
        for i in range(n):
            np[i] = (0, 0, 0)
        np.write()
    except Exception:
        pass


def run_boot(cfg_path=BOOT_CFG_FILE, pin_cls=None, pwm_cls=None, np_mod=None):
    """执行上电安全初始化：熄灭灯光、静默蜂鸣器、清零安全电机引脚。"""
    p_cls = pin_cls or Pin
    if p_cls is None:
        return False

    cfg = _load_boot_cfg(cfg_path)
    chip = str(cfg.get("driver_chip", "safe")).strip().lower()

    rgb_pin = cfg.get("rgb_pin", ONBOARD_RGB_PIN)
    if rgb_pin is not None:
        _clear_neopixel(rgb_pin, 1, pin_cls=p_cls, np_mod=np_mod)

    buz_pin = cfg.get("buzzer_pin", BUZZER_PIN)
    if buz_pin is not None:
        _safe_pin_low(buz_pin, pin_cls=p_cls, pwm_cls=pwm_cls)

    pulled_low = set()
    for p in SAFE_MOTOR_PINS:
        _safe_pin_low(p, pin_cls=p_cls, pwm_cls=pwm_cls)
        pulled_low.add(p)

    custom_motors = cfg.get("motor_pins")
    if chip == "at8236":
        pins = custom_motors if isinstance(custom_motors, (list, tuple)) and custom_motors else AT8236_MOTOR_PINS
        for p in pins:
            if p is not None and int(p) not in pulled_low:
                _safe_pin_low(int(p), pin_cls=p_cls, pwm_cls=pwm_cls)
                pulled_low.add(int(p))
    elif chip == "drv8837":
        pins = custom_motors if isinstance(custom_motors, (list, tuple)) and custom_motors else DRV8837_MOTOR_PINS
        for p in pins:
            if p is not None and int(p) not in pulled_low:
                _safe_pin_low(int(p), pin_cls=p_cls, pwm_cls=pwm_cls)
                pulled_low.add(int(p))
    else:
        for p in SHARED_PULLDOWN_PINS:
            if p not in pulled_low:
                _safe_pin_pulldown(p, pin_cls=p_cls)

    ring_pin = cfg.get("ring_pin")
    ring_leds = cfg.get("ring_leds", 0)
    if ring_pin is not None and int(ring_leds or 0) > 0:
        _clear_neopixel(int(ring_pin), int(ring_leds), pin_cls=p_cls, np_mod=np_mod)

    color_led_pin = cfg.get("color_led_pin")
    if color_led_pin is not None:
        _safe_pin_low(int(color_led_pin), pin_cls=p_cls, pwm_cls=pwm_cls)

    gc.collect()
    return True


if _HAS_MACHINE:
    try:
        run_boot()
    except Exception:
        pass
