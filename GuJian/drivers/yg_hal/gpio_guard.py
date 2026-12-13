# -*- coding: utf-8 -*-
"""
yg_hal.gpio_guard —— ESP32-S3 GPIO 引脚占用冲突登记表
========================================================================
核心规则：
  1. 登记所有已分配的物理 GPIO；
  2. 普通 GPIO（电机 PWM/编码器/ADC/按键/蜂鸣器/RGB 等）独占使用，重复占用立即抛出中文 RuntimeError；
  3. 同一 I2C 总线（bus_id、SDA、SCL 三者完全一致）允许多个从设备共享登记，内部按 owner 引用计数管理；
     若 bus_id 不同但复用相同引脚、或同 bus_id 更换了 SDA/SCL 引脚、或与普通 GPIO 冲突，则立即报错；
  4. 支持按引脚、按 owner 精确释放与全表 reset（便于热重配与单元测试隔离）。
"""


class GpioGuard(object):
    """GPIO 与 I2C 引脚占用冲突管理器。"""

    def __init__(self):
        # pin(int) -> dict:
        #   独占 GPIO: {"kind": "gpio", "owner": str, "role": str}
        #   共享 I2C : {"kind": "i2c", "bus_id": int, "role": "sda"|"scl", "owners": set[str]}
        self._pins = {}
        # bus_id(int) -> {"sda": int, "scl": int, "freq": int, "owners": set[str]}
        self._i2c_buses = {}

    @staticmethod
    def _norm_pin(pin):
        if pin is None:
            raise RuntimeError("[GPIO校验失败] 引脚编号不能为 None，请显式传入有效 GPIO 编号")
        if isinstance(pin, bool):
            raise RuntimeError("[GPIO校验失败] 引脚编号类型错误 (%r)，必须为整数 GPIO 编号" % (pin,))
        try:
            p = int(pin)
        except Exception:
            raise RuntimeError("[GPIO校验失败] 无效的引脚编号: %r" % (pin,))
        if p < 0 or p > 48:
            raise RuntimeError("[GPIO校验失败] 引脚编号 IO%d 超出 ESP32-S3 有效范围 (0~48)" % p)
        return p

    def _format_holder(self, info):
        if info["kind"] == "i2c":
            owners = ", ".join(sorted(info["owners"]))
            return "I2C%d.%s (共享持有者: %s)" % (info["bus_id"], info["role"].upper(), owners)
        return "普通GPIO[%s] (持有者: %s)" % (info["role"], info["owner"])

    def claim_pin(self, pin, owner, role="gpio"):
        """独占登记单个普通 GPIO 引脚。冲突时抛出清晰的中文 RuntimeError。"""
        p = self._norm_pin(pin)
        owner_s = str(owner)
        role_s = str(role or "gpio")
        existing = self._pins.get(p)
        if existing is not None:
            raise RuntimeError(
                "[GPIO冲突] 引脚 IO%d 已被 %s 占用，[%s (%s)] 无法重复分配"
                % (p, self._format_holder(existing), owner_s, role_s)
            )
        self._pins[p] = {
            "kind": "gpio",
            "owner": owner_s,
            "role": role_s,
        }
        return p

    def claim_pins(self, pin_specs, owner):
        """
        原子性批量申请多个独占 GPIO（全成功或全回滚）。
        :param pin_specs: list/tuple of (pin, role) 或 pin 整数序列
        """
        claimed = []
        try:
            normed = []
            for item in pin_specs:
                if isinstance(item, (tuple, list)):
                    p, role = item[0], item[1]
                else:
                    p, role = item, "gpio"
                normed.append((self._norm_pin(p), str(role)))
            for p, role in normed:
                self.claim_pin(p, owner, role=role)
                claimed.append(p)
            return claimed
        except Exception:
            for p in claimed:
                self.release_pin(p, owner=owner)
            raise

    def claim_i2c(self, bus_id, sda, scl, owner, freq=400000):
        """
        登记 I2C 总线引脚占用。
        规则：
          - 允许同一 (bus_id, sda, scl) 被多个从设备 owner 共享；
          - 不允许同 bus_id 对应不同 (sda, scl)；
          - 不允许不同 bus_id 复用相同的 sda/scl 引脚；
          - 不允许与已占用的普通 GPIO 冲突；
          - 不允许 sda == scl。
        """
        if bus_id is None or sda is None or scl is None:
            raise RuntimeError(
                "[I2C配置缺失] 必须显式指定 I2C 总线号(bus_id)、SDA 与 SCL 引脚 (收到 bus=%r, sda=%r, scl=%r)"
                % (bus_id, sda, scl)
            )
        bid = int(bus_id)
        if bid not in (0, 1):
            raise RuntimeError("[I2C配置错误] ESP32-S3 仅支持 I2C0 或 I2C1，收到 bus_id=%d" % bid)
        sda_p = self._norm_pin(sda)
        scl_p = self._norm_pin(scl)
        owner_s = str(owner)
        if sda_p == scl_p:
            raise RuntimeError("[I2C冲突] I2C%d 的 SDA 与 SCL 不能为同一引脚 IO%d" % (bid, sda_p))

        existing_bus = self._i2c_buses.get(bid)
        if existing_bus is not None:
            if existing_bus["sda"] != sda_p or existing_bus["scl"] != scl_p:
                raise RuntimeError(
                    "[I2C引脚冲突] I2C%d 已绑定为 (SDA=IO%d, SCL=IO%d, 持有者: %s)，[%s] 不能切换为 (SDA=IO%d, SCL=IO%d)"
                    % (
                        bid,
                        existing_bus["sda"],
                        existing_bus["scl"],
                        ", ".join(sorted(existing_bus["owners"])),
                        owner_s,
                        sda_p,
                        scl_p,
                    )
                )
            existing_bus["owners"].add(owner_s)
            self._pins[sda_p]["owners"].add(owner_s)
            self._pins[scl_p]["owners"].add(owner_s)
            return bid, sda_p, scl_p

        # 检查两根引脚是否已被其他总线或普通 GPIO 占用
        for p, role in ((sda_p, "sda"), (scl_p, "scl")):
            holder = self._pins.get(p)
            if holder is not None:
                raise RuntimeError(
                    "[I2C引脚冲突] 引脚 IO%d 已被 %s 占用，[%s] 无法初始化 I2C%d.%s"
                    % (p, self._format_holder(holder), owner_s, bid, role.upper())
                )

        self._i2c_buses[bid] = {
            "sda": sda_p,
            "scl": scl_p,
            "freq": int(freq),
            "owners": {owner_s},
        }
        self._pins[sda_p] = {
            "kind": "i2c",
            "bus_id": bid,
            "role": "sda",
            "owners": {owner_s},
        }
        self._pins[scl_p] = {
            "kind": "i2c",
            "bus_id": bid,
            "role": "scl",
            "owners": {owner_s},
        }
        return bid, sda_p, scl_p

    def release_pin(self, pin, owner=None):
        """释放单个引脚登记（若传入 owner 且归属不匹配则跳过）。"""
        p = self._norm_pin(pin)
        info = self._pins.get(p)
        if info is None:
            return False
        if info["kind"] == "gpio":
            if owner is not None and info["owner"] != str(owner):
                return False
            self._pins.pop(p, None)
            return True

        # I2C 引脚仅在指明 owner 或强制清空时释放
        if owner is None:
            self.release_i2c(info["bus_id"], owner=None)
            return True
        return self.release_i2c(info["bus_id"], owner=owner)

    def release_i2c(self, bus_id, owner=None):
        """释放 I2C 总线的指定 owner（最后一个 owner 退出后回收总线与两根引脚）。"""
        bid = int(bus_id)
        bus = self._i2c_buses.get(bid)
        if bus is None:
            return False
        if owner is None:
            bus["owners"].clear()
        else:
            owner_s = str(owner)
            if owner_s not in bus["owners"]:
                return False
            bus["owners"].discard(owner_s)
            for p in (bus["sda"], bus["scl"]):
                if p in self._pins and self._pins[p]["kind"] == "i2c":
                    self._pins[p]["owners"].discard(owner_s)

        if not bus["owners"]:
            sda_p, scl_p = bus["sda"], bus["scl"]
            self._pins.pop(sda_p, None)
            self._pins.pop(scl_p, None)
            self._i2c_buses.pop(bid, None)
        return True

    def release_owner(self, owner):
        """释放指定 owner 持有的全部独占 GPIO 与 I2C 共享引用。"""
        owner_s = str(owner)
        removed = 0
        for p in list(self._pins.keys()):
            info = self._pins.get(p)
            if info and info["kind"] == "gpio" and info["owner"] == owner_s:
                self._pins.pop(p, None)
                removed += 1
        for bid in list(self._i2c_buses.keys()):
            if self.release_i2c(bid, owner=owner_s):
                removed += 1
        return removed

    def is_claimed(self, pin):
        return self._norm_pin(pin) in self._pins

    def get_pin_info(self, pin):
        p = self._norm_pin(pin)
        info = self._pins.get(p)
        if info is None:
            return None
        copy_d = dict(info)
        if "owners" in copy_d:
            copy_d["owners"] = sorted(copy_d["owners"])
        return copy_d

    def list_allocations(self):
        out = {}
        for p in sorted(self._pins.keys()):
            out[p] = self.get_pin_info(p)
        return out

    def reset(self):
        """清空全部登记（用于单测或整板软复位重配）。"""
        self._pins.clear()
        self._i2c_buses.clear()


gpio_guard = GpioGuard()


def claim_pin(pin, owner, role="gpio"):
    return gpio_guard.claim_pin(pin, owner, role=role)


def claim_pins(pin_specs, owner):
    return gpio_guard.claim_pins(pin_specs, owner)


def claim_i2c(bus_id, sda, scl, owner, freq=400000):
    return gpio_guard.claim_i2c(bus_id, sda, scl, owner, freq=freq)


def release_pin(pin, owner=None):
    return gpio_guard.release_pin(pin, owner=owner)


def release_owner(owner):
    return gpio_guard.release_owner(owner)


def reset_gpio_guard():
    gpio_guard.reset()
