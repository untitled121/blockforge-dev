# -*- coding: utf-8 -*-
"""
yg_hal.pca9546 —— PCA9546ADR 四通道 I2C 多路复用器与 MuxI2CChannel 代理
========================================================================
特性：
  - 默认 7 位地址 0x70（可配 0x70~0x77），支持 CH0 ~ CH3；
  - MuxI2CChannel 提供与原生 machine.I2C 完全兼容的鸭子类型接口：
    scan / readfrom / readfrom_into / writeto / readfrom_mem / writeto_mem /
    readfrom_mem_into / writevto；
  - 每次通过 MuxI2CChannel 读写前默认自动发送切通道控制字节，确保多通道并发访问不串台；
    可选 cache_channel=True 开启同通道缓存跳写以降低总线开销；
  - 严格遵循“先 init -> 再获取/读写通道”铁律，未 init 时报错提示清晰中文。
"""

from .i2c_bus import acquire_i2c, release_i2c_owner, scan_i2c_addr

DEFAULT_PCA9546_ADDR = 0x70
VALID_CHANNELS = (0, 1, 2, 3)


class MuxI2CChannel(object):
    """与 machine.I2C 鸭子类型兼容的 PCA9546 单通道代理对象。"""

    def __init__(self, mux, channel):
        ch = int(channel)
        if ch not in VALID_CHANNELS:
            raise ValueError("[PCA9546] 通道号必须为 0~3，收到 %r" % (channel,))
        self.mux = mux
        self.channel = ch

    def _select(self):
        self.mux._require_inited("使用 I2C 通道 CH%d" % self.channel)
        force = not bool(getattr(self.mux, "cache_channel", False))
        self.mux.select_channel(self.channel, force=force)
        return self.mux._i2c

    def scan(self):
        i2c = self._select()
        devs = list(i2c.scan() or ())
        mux_addr = self.mux.addr
        return [d for d in devs if d != mux_addr]

    def readfrom(self, addr, nbytes, stop=True):
        i2c = self._select()
        return i2c.readfrom(addr, nbytes, stop)

    def readfrom_into(self, addr, buf, stop=True):
        i2c = self._select()
        return i2c.readfrom_into(addr, buf, stop)

    def writeto(self, addr, buf, stop=True):
        i2c = self._select()
        return i2c.writeto(addr, buf, stop)

    def writevto(self, addr, vector, stop=True):
        i2c = self._select()
        return i2c.writevto(addr, vector, stop)

    def readfrom_mem(self, addr, memaddr, nbytes, **kwargs):
        i2c = self._select()
        return i2c.readfrom_mem(addr, memaddr, nbytes, **kwargs)

    def readfrom_mem_into(self, addr, memaddr, buf, **kwargs):
        i2c = self._select()
        return i2c.readfrom_mem_into(addr, memaddr, buf, **kwargs)

    def writeto_mem(self, addr, memaddr, buf, **kwargs):
        i2c = self._select()
        return i2c.writeto_mem(addr, memaddr, buf, **kwargs)

    def deinit(self):
        # 通道代理销毁不应关闭共享主总线
        pass


class PCA9546(object):
    """PCA9546ADR 4 通道 I2C 多路复用器驱动。"""

    def __init__(self, name="default", cache_channel=False):
        self.name = str(name or "default")
        self.cache_channel = bool(cache_channel)
        self._owner_tag = "pca9546:%s" % self.name
        self._i2c = None
        self.addr = DEFAULT_PCA9546_ADDR
        self._inited = False
        self._active_mask = None
        self._active_channel = None
        self._channels = {}

    def _require_inited(self, action="操作 PCA9546"):
        if not self._inited or self._i2c is None:
            raise RuntimeError(
                "[PCA9546:%s] 尚未初始化 (%s 失败)，请先调用 init(i2c=...) 或 init(i2c_id=..., sda=..., scl=...)"
                % (self.name, action)
            )

    def init(self, i2c=None, i2c_id=None, sda=None, scl=None, addr=DEFAULT_PCA9546_ADDR, freq=400000, i2c_cls=None, pin_cls=None):
        """
        显式初始化 PCA9546ADR：绑定主 I2C 总线并验证芯片在线。
        初始化完成后默认清空全部通道选通 (mask=0x00)。
        """
        self.deinit()
        addr_int = int(addr, 0) if isinstance(addr, str) else int(addr)
        if addr_int < 0x70 or addr_int > 0x77:
            raise RuntimeError("[PCA9546:%s] 从机地址 0x%02X 无效（PCA9546 范围为 0x70~0x77）" % (self.name, addr_int))

        i2c_obj = acquire_i2c(
            self._owner_tag,
            i2c=i2c,
            bus_id=i2c_id,
            sda=sda,
            scl=scl,
            freq=freq,
            i2c_cls=i2c_cls,
            pin_cls=pin_cls,
        )
        devs, found = scan_i2c_addr(i2c_obj, addr_int)
        if not found:
            release_i2c_owner(self._owner_tag)
            raise RuntimeError(
                "[PCA9546:%s] 未在总线上检测到地址 0x%02X (scan=%s)"
                % (self.name, addr_int, [hex(d) for d in devs])
            )

        self._i2c = i2c_obj
        self.addr = addr_int
        self._inited = True
        self._active_mask = None
        self._active_channel = None
        self.disable_all()
        return True

    def select_mask(self, mask, force=False):
        """写入 4 位通道掩码 (0x00~0x0F)。"""
        self._require_inited("设置通道掩码")
        m = int(mask) & 0x0F
        if (not force) and self.cache_channel and self._active_mask == m:
            return m
        self._i2c.writeto(self.addr, bytes([m]))
        self._active_mask = m
        self._active_channel = None
        for ch in VALID_CHANNELS:
            if m == (1 << ch):
                self._active_channel = ch
                break
        return m

    def select_channel(self, ch, force=False):
        """切换至单通道 CH0~CH3。"""
        self._require_inited("切换通道 CH%r" % (ch,))
        ch_i = int(ch)
        if ch_i not in VALID_CHANNELS:
            raise ValueError("[PCA9546:%s] 无效通道号 %r，仅支持 CH0~CH3" % (self.name, ch))
        if (not force) and self.cache_channel and self._active_channel == ch_i and self._active_mask == (1 << ch_i):
            return ch_i
        self._i2c.writeto(self.addr, bytes([1 << ch_i]))
        self._active_mask = 1 << ch_i
        self._active_channel = ch_i
        return ch_i

    def disable_all(self):
        """关闭全部 4 个通道 (写入 0x00)。"""
        self._require_inited("关闭全部通道")
        self._i2c.writeto(self.addr, b"\x00")
        self._active_mask = 0
        self._active_channel = None
        return True

    def read_mask(self):
        """读取芯片当前生效的通道控制位 (0x00~0x0F)。"""
        self._require_inited("读取通道掩码")
        val = self._i2c.readfrom(self.addr, 1)[0] & 0x0F
        self._active_mask = val
        return val

    def channel(self, ch):
        """获取指定通道 (0~3) 的 MuxI2CChannel 鸭子类型代理。"""
        self._require_inited("获取通道代理 CH%r" % (ch,))
        ch_i = int(ch)
        if ch_i not in VALID_CHANNELS:
            raise ValueError("[PCA9546:%s] 无效通道号 %r，仅支持 CH0~CH3" % (self.name, ch))
        proxy = self._channels.get(ch_i)
        if proxy is None:
            proxy = MuxI2CChannel(self, ch_i)
            self._channels[ch_i] = proxy
        return proxy

    def deinit(self):
        if self._inited and self._i2c is not None:
            try:
                self._i2c.writeto(self.addr, b"\x00")
            except Exception:
                pass
        self._inited = False
        self._i2c = None
        self._active_mask = None
        self._active_channel = None
        self._channels.clear()
        release_i2c_owner(self._owner_tag)
