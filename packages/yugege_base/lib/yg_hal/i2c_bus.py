# -*- coding: utf-8 -*-
"""
yg_hal.i2c_bus —— 显式 I2C 总线创建、复用与单次 scan() 工具
========================================================================
核心原则：
  - 必须显式传入已有 i2c 对象（原生 machine.I2C 或 MuxI2CChannel）或完整的 (bus_id, sda, scl)；
  - 严禁猜测引脚或反接 (sda, scl) 重试；
  - 同一 (bus_id, sda, scl) 通过 gpio_guard 校验并共享缓存实例。
"""

from .compat import HAS_MACHINE, I2C, Pin
from .gpio_guard import gpio_guard

# (bus_id, sda, scl) -> i2c_obj
_I2C_INSTANCE_CACHE = {}


def is_i2c_like(obj):
    """判断对象是否满足 machine.I2C / MuxI2CChannel 鸭子类型接口。"""
    return obj is not None and hasattr(obj, "scan") and (
        hasattr(obj, "writeto") or hasattr(obj, "writeto_mem")
    )


def acquire_i2c(owner, i2c=None, bus_id=None, sda=None, scl=None, freq=400000, i2c_cls=None, pin_cls=None):
    """
    显式获取 I2C 总线实例（或直通 MuxI2CChannel）。
    若传入 i2c 对象，直接校验其鸭子类型并返回（不占用物理新总线）；
    若未传入 i2c，则要求 bus_id/sda/scl 全部显式指定，通过 gpio_guard 登记共享后创建或复用。
    """
    owner_s = str(owner)
    if i2c is not None:
        if not is_i2c_like(i2c):
            raise RuntimeError("[%s] 传入的 i2c 对象无效（缺少 scan/writeto 接口）: %r" % (owner_s, i2c))
        return i2c

    if bus_id is None or sda is None or scl is None:
        raise RuntimeError(
            "[%s] 未传入 i2c 对象，且未完整指定 I2C 参数 (bus_id=%r, sda=%r, scl=%r)，严禁隐式猜测引脚"
            % (owner_s, bus_id, sda, scl)
        )

    bid, sda_p, scl_p = gpio_guard.claim_i2c(bus_id, sda, scl, owner=owner_s, freq=freq)
    key = (bid, sda_p, scl_p)
    cached = _I2C_INSTANCE_CACHE.get(key)
    if cached is not None:
        return cached

    ic = i2c_cls if i2c_cls is not None else I2C
    pc = pin_cls if pin_cls is not None else Pin
    if ic is None or pc is None:
        gpio_guard.release_i2c(bid, owner=owner_s)
        raise RuntimeError(
            "[%s] 当前非 MicroPython 硬件环境且未传入测试 Mock i2c 对象，无法创建 I2C%d(SDA=%d, SCL=%d)"
            % (owner_s, bid, sda_p, scl_p)
        )

    try:
        obj = ic(bid, scl=pc(scl_p), sda=pc(sda_p), freq=int(freq))
    except Exception:
        gpio_guard.release_i2c(bid, owner=owner_s)
        raise
    _I2C_INSTANCE_CACHE[key] = obj
    return obj


def release_i2c_owner(owner):
    """释放 owner 持有的 I2C 总线登记，并在总线无持有者时清理实例缓存。"""
    owner_s = str(owner)
    gpio_guard.release_owner(owner_s)
    # 清理已不再活跃的总线缓存
    for key in list(_I2C_INSTANCE_CACHE.keys()):
        bid, sda_p, scl_p = key
        info = gpio_guard.get_pin_info(sda_p)
        if info is None or info.get("kind") != "i2c" or info.get("bus_id") != bid:
            obj = _I2C_INSTANCE_CACHE.pop(key, None)
            if obj is not None and hasattr(obj, "deinit"):
                try:
                    obj.deinit()
                except Exception:
                    pass


def reset_i2c_cache():
    for key in list(_I2C_INSTANCE_CACHE.keys()):
        obj = _I2C_INSTANCE_CACHE.pop(key, None)
        if obj is not None and hasattr(obj, "deinit"):
            try:
                obj.deinit()
            except Exception:
                pass


def scan_i2c_addr(i2c_obj, addr):
    """单次扫描 I2C 总线，返回 (已应答地址列表, 目标地址是否存在)。"""
    if i2c_obj is None:
        return [], False
    try:
        devs = list(i2c_obj.scan() or ())
    except Exception:
        return [], False
    return devs, (int(addr) in devs)
