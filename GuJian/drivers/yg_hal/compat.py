# -*- coding: utf-8 -*-
"""
yg_hal.compat —— MicroPython / CPython 兼容时间、数学与硬件导入辅助
"""

try:
    import utime as time
except ImportError:
    import time

if not hasattr(time, "ticks_ms"):
    time.ticks_ms = lambda: int(time.time() * 1000)
if not hasattr(time, "ticks_diff"):
    time.ticks_diff = lambda a, b: a - b
if not hasattr(time, "sleep_ms"):
    time.sleep_ms = lambda ms: time.sleep(ms / 1000.0)
if not hasattr(time, "sleep_us"):
    time.sleep_us = lambda us: time.sleep(us / 1000000.0)

try:
    import ujson as json
except ImportError:
    import json

try:
    import machine
    from machine import Pin, PWM, I2C
    HAS_MACHINE = True
except ImportError:
    machine = None
    Pin = None
    PWM = None
    I2C = None
    HAS_MACHINE = False


ticks_ms = time.ticks_ms
ticks_diff = time.ticks_diff
sleep_ms = time.sleep_ms
sleep_us = time.sleep_us


def now_ms():
    return time.ticks_ms()


def elapsed_ms(start_ms):
    return time.ticks_diff(time.ticks_ms(), start_ms)


def clamp(val, lo, hi):
    if val < lo:
        return lo
    if val > hi:
        return hi
    return val


def wrap_deg(deg):
    """将角度归一化至 (-180.0, +180.0] 度。"""
    d = float(deg)
    while d > 180.0:
        d -= 360.0
    while d <= -180.0:
        d += 360.0
    return d
