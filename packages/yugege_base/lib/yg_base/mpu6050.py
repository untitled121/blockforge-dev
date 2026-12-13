# -*- coding: utf-8 -*-
"""
yg_base.mpu6050 —— 独立 MPU6050 六轴姿态驱动 + 与轮子解耦的手动校准工具
========================================================================
核心特性：
  1. 保留 ±250°/s 满量程（gyro_cfg=0, LSB=131.0）、100Hz 采样 (0x19=0x09) + 42Hz DLPF (0x1A=0x03)；
  2. 支持直接 I2C 总线或 PCA9546 MuxI2CChannel，单次 scan() 探测 0x68（严禁反接引脚猜探）；
  3. 保持连续展开 Yaw (不回绕 ±180°) + 可选 wrapped 读数；
  4. 提供与电机/轮子完全解耦的手动按直边按键校准比例系数 (calc_gyro_scale / calibrate_manual_by_keys)。
"""

import math
from yg_hal.compat import now_ms, sleep_ms, ticks_ms, ticks_diff, wrap_deg
from yg_hal.debug_log import is_debug, log_action
from yg_hal.i2c_bus import acquire_i2c, release_i2c_owner, scan_i2c_addr

DEFAULT_MPU_ADDR = 0x68
GYRO_FULL_SCALE_DPS = 250.0


class _MPU6050Core(object):
    """MPU6050_light 底层寄存器与互补滤波核。"""

    def __init__(self, i2c, addr=DEFAULT_MPU_ADDR):
        self.i2c = i2c
        self.addr = int(addr)
        self.gyro_lsb = 131.0
        self.acc_lsb = 16384.0
        self.gyro_off = [0.0, 0.0, 0.0]
        self.acc_off = [0.0, 0.0, 0.0]
        self.filter_coef = 0.98
        self.upside_down = False
        self.angle_x = 0.0
        self.angle_y = 0.0
        self.angle_z = 0.0
        self.acc = [0.0, 0.0, 1.0]
        self.gyro = [0.0, 0.0, 0.0]
        self.temp = 0.0
        self._prev_ms = 0
        self.ok = False

    def _w(self, reg, val):
        self.i2c.writeto_mem(self.addr, reg, bytes([val & 0xFF]))

    def begin(self, gyro_cfg=0, acc_cfg=0):
        # 保留 0x1B=0x00 (±250 °/s) 与 100Hz + 42Hz DLPF 配置
        self._w(0x6B, 0x01)
        self._w(0x19, 0x09)
        self._w(0x1A, 0x03)
        if gyro_cfg == 0:
            self.gyro_lsb = 131.0
            self._w(0x1B, 0x00)
        elif gyro_cfg == 1:
            self.gyro_lsb = 65.5
            self._w(0x1B, 0x08)
        elif gyro_cfg == 2:
            self.gyro_lsb = 32.8
            self._w(0x1B, 0x10)
        else:
            self.gyro_lsb = 16.4
            self._w(0x1B, 0x18)

        if acc_cfg == 0:
            self.acc_lsb = 16384.0
            self._w(0x1C, 0x00)
        elif acc_cfg == 1:
            self.acc_lsb = 8192.0
            self._w(0x1C, 0x08)
        elif acc_cfg == 2:
            self.acc_lsb = 4096.0
            self._w(0x1C, 0x10)
        else:
            self.acc_lsb = 2048.0
            self._w(0x1C, 0x18)

        sleep_ms(100)
        self.fetch()
        self.angle_x = self._acc_angle_x()
        self.angle_y = self._acc_angle_y()
        self._prev_ms = now_ms()
        self.ok = True
        return 0

    def fetch(self):
        raw = self.i2c.readfrom_mem(self.addr, 0x3B, 14)

        def s16(h, l):
            v = (h << 8) | l
            return v - 65536 if v >= 32768 else v

        ax = s16(raw[0], raw[1])
        ay = s16(raw[2], raw[3])
        az = s16(raw[4], raw[5])
        tp = s16(raw[6], raw[7])
        gx = s16(raw[8], raw[9])
        gy = s16(raw[10], raw[11])
        gz = s16(raw[12], raw[13])

        sign = -1.0 if self.upside_down else 1.0
        self.acc[0] = ax / self.acc_lsb - self.acc_off[0]
        self.acc[1] = ay / self.acc_lsb - self.acc_off[1]
        self.acc[2] = sign * az / self.acc_lsb - self.acc_off[2]
        self.temp = (tp + 12412.0) / 340.0
        self.gyro[0] = gx / self.gyro_lsb - self.gyro_off[0]
        self.gyro[1] = gy / self.gyro_lsb - self.gyro_off[1]
        self.gyro[2] = sign * gz / self.gyro_lsb - self.gyro_off[2]

    @staticmethod
    def _wrap_limit(angle, limit):
        if angle != angle or angle in (float("inf"), float("-inf")):
            return 0.0
        angle = math.fmod(angle, 2.0 * limit)
        if angle > limit:
            angle -= 2.0 * limit
        if angle < -limit:
            angle += 2.0 * limit
        return angle

    def _acc_angle_x(self):
        az = self.acc[2]
        sgz = 1.0 if az >= 0 else -1.0
        return math.atan2(self.acc[1], sgz * math.sqrt(az * az + self.acc[0] * self.acc[0])) * 57.29578

    def _acc_angle_y(self):
        az = self.acc[2]
        return -math.atan2(self.acc[0], math.sqrt(az * az + self.acc[1] * self.acc[1])) * 57.29578

    def update(self, t_now_ms=None):
        self.fetch()
        ax = self._acc_angle_x()
        ay = self._acc_angle_y()
        sgz = 1.0 if self.acc[2] >= 0 else -1.0
        t = now_ms() if t_now_ms is None else int(t_now_ms)
        dt = ticks_diff(t, self._prev_ms) * 0.001
        self._prev_ms = t
        if dt > 5.0 or dt < 0.0:
            dt = 0.0
        self.angle_x = self._wrap_limit(
            self.filter_coef * (ax + self._wrap_limit(self.angle_x + self.gyro[0] * dt - ax, 180.0))
            + (1.0 - self.filter_coef) * ax,
            180.0,
        )
        self.angle_y = self._wrap_limit(
            self.filter_coef * (ay + self._wrap_limit(self.angle_y + sgz * self.gyro[1] * dt - ay, 90.0))
            + (1.0 - self.filter_coef) * ay,
            90.0,
        )
        gz_eff = self.gyro[2]
        if abs(gz_eff) < 0.12:
            gz_eff = 0.0
        self.angle_z += gz_eff * dt

    def calc_offsets(self, calib_gyro=True, calib_acc=True, samples=500, sleep_fn=None):
        slp = sleep_fn or sleep_ms
        if calib_gyro:
            self.gyro_off = [0.0, 0.0, 0.0]
        if calib_acc:
            self.acc_off = [0.0, 0.0, 0.0]
        acc = [0.0, 0.0, 0.0]
        gyr = [0.0, 0.0, 0.0]
        n = max(1, int(samples))
        for _ in range(n):
            self.fetch()
            acc[0] += self.acc[0]
            acc[1] += self.acc[1]
            acc[2] += self.acc[2] - 1.0
            gyr[0] += self.gyro[0]
            gyr[1] += self.gyro[1]
            gyr[2] += self.gyro[2]
            slp(1)
        if calib_acc:
            self.acc_off = [acc[0] / n, acc[1] / n, acc[2] / n]
        if calib_gyro:
            self.gyro_off = [gyr[0] / n, gyr[1] / n, gyr[2] / n]
        self._prev_ms = now_ms()


def calc_gyro_scale(target_deg, measured_deg):
    """由目标转角与未缩放实测角计算 6 位陀螺仪比例系数。"""
    tgt = abs(float(target_deg))
    meas = abs(float(measured_deg))
    if tgt < 1e-3 or meas < 1e-3:
        raise RuntimeError("[MPU6050] 目标角度 (%r) 或实测角度 (%r) 过小，无法计算比例系数" % (target_deg, measured_deg))
    return round(tgt / meas, 6)


def calc_gyro_scale_ols(steps):
    """多点最小二乘 OLS 拟合陀螺仪比例系数: sum(|t|*|m|) / sum(m^2)。"""
    sum_xy = 0.0
    sum_xx = 0.0
    for item in steps:
        if isinstance(item, dict):
            t = abs(float(item["target_deg"]))
            m = abs(float(item["measured_deg"]))
        else:
            t = abs(float(item[0]))
            m = abs(float(item[1]))
        sum_xy += t * m
        sum_xx += m * m
    if sum_xx <= 1e-6:
        raise RuntimeError("[MPU6050] OLS 样本能量为零，无法拟合比例系数")
    return round(sum_xy / sum_xx, 6)


class MPU6050(object):
    """独立命名 MPU6050 姿态传感器类（±250°/s 连续展开角 + 解耦手动校准）。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "mpu6050:%s" % self.name
        self._inited = False
        self._configured = False
        self._i2c = None
        self.addr = DEFAULT_MPU_ADDR
        self._core = None
        self.gyro_scale = 1.0
        self.upside_down = False
        self._yaw_offset = 0.0

    def _require_inited(self, action="读取 MPU6050"):
        if not self._inited or self._core is None:
            raise RuntimeError(
                "[MPU6050:%s] 尚未初始化 I2C 或芯片未就绪 (%s 失败)，请先调用 init(i2c=...) 或 init(i2c_id=..., sda=..., scl=...)"
                % (self.name, action)
            )

    def _require_configured(self, action="读取姿态"):
        self._require_inited(action)
        if not self._configured:
            raise RuntimeError(
                "[MPU6050:%s] 尚未配置陀螺仪比例/安装方向 (%s 失败)，请先调用 configure(gyro_scale=..., upside_down=...) 或 calibrate_manual_by_keys(...)"
                % (self.name, action)
            )

    def init(
        self,
        i2c=None,
        i2c_id=None,
        sda=None,
        scl=None,
        addr=DEFAULT_MPU_ADDR,
        freq=400000,
        i2c_cls=None,
        pin_cls=None,
        required=False,
    ):
        """
        显式绑定直连 I2C 或 PCA9546 MuxI2CChannel，单次 scan() 探测 0x68 并以 ±250°/s 初始化。
        严禁反接引脚尝试，严禁隐式读取 JSON。
        """
        self.deinit()
        addr_int = int(addr, 0) if isinstance(addr, str) else int(addr)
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
            msg = "[MPU6050:%s] 总线 scan=%s 未检测到 0x%02X，跳过初始化" % (
                self.name, [hex(d) for d in devs], addr_int
            )
            print(msg)
            if required:
                raise RuntimeError(msg)
            return False

        core = _MPU6050Core(i2c_obj, addr=addr_int)
        try:
            core.begin(gyro_cfg=0, acc_cfg=0)
        except Exception as e:
            release_i2c_owner(self._owner_tag)
            if required:
                raise RuntimeError("[MPU6050:%s] 芯片寄存器初始化失败: %s" % (self.name, e))
            print("[MPU6050:%s] 初始化失败，已跳过:" % self.name, e)
            return False

        self._i2c = i2c_obj
        self.addr = addr_int
        self._core = core
        self._inited = True
        self._configured = False
        self.gyro_scale = 1.0
        self.upside_down = False
        self._yaw_offset = 0.0
        return True

    def is_ready(self):
        return bool(self._inited and self._core is not None)

    def is_configured(self):
        return bool(self._inited and self._core is not None and self._configured)

    def configure(self, gyro_scale=1.0, upside_down=False, filter_coef=0.98):
        """显式配置陀螺仪标度系数与正反装方向。"""
        self._require_inited("配置参数")
        scale = float(gyro_scale)
        if scale <= 0.0:
            raise ValueError("[MPU6050:%s] gyro_scale 必须 > 0，收到 %r" % (self.name, gyro_scale))
        self.set_upside_down(upside_down)
        self.gyro_scale = scale
        self._core.filter_coef = float(filter_coef)
        self._configured = True
        return True

    def set_upside_down(self, upside_down):
        self._require_inited("设置正反装方向")
        new_ud = bool(upside_down)
        old_ud = bool(self.upside_down)
        if old_ud != new_ud:
            self._core.gyro_off[2] = -self._core.gyro_off[2]
            self._core.acc_off[2] = -self._core.acc_off[2]
        self.upside_down = new_ud
        self._core.upside_down = new_ud

    def calibrate_zero(self, calib_gyro=True, calib_acc=False, settle_ms=300, samples=500, sleep_fn=None):
        """静止状态下校准零漂并将当前航向角清零。"""
        self._require_inited("静止零偏校准")
        t0 = ticks_ms()
        slp = sleep_fn or sleep_ms
        if int(settle_ms) > 0:
            slp(int(settle_ms))
        self._core.calc_offsets(calib_gyro=calib_gyro, calib_acc=calib_acc, samples=samples, sleep_fn=slp)
        self.reset_yaw(0.0)
        if is_debug():
            log_action(
                "MPU6050:" + self.name,
                "calibrate_zero",
                "samples=%d settle_ms=%d dt_ms=%d" % (int(samples), int(settle_ms), ticks_diff(ticks_ms(), t0)),
            )
        return True

    def reset_yaw(self, angle=0.0):
        """重置连续展开航向角为指定基准角（保留当前 gyro_scale）。"""
        self._require_inited("重置航向角")
        self._yaw_offset = float(angle) - (self._core.angle_z * self.gyro_scale)
        return float(angle)

    def update(self, now_ms=None):
        self._require_inited("更新姿态数据")
        self._core.update(t_now_ms=now_ms)

    def get_raw_yaw(self):
        """返回未经 gyro_scale 缩放的原始累计 Z 轴积分角（供比例标定）。"""
        self._require_inited("读取原始偏航角")
        return float(self._core.angle_z)

    def get_yaw(self, update=False):
        """读取连续展开的绝对航向角（逆时针为正，不回绕 ±180°）。"""
        self._require_configured("读取偏航角")
        if update:
            self.update()
        return float(self._core.angle_z * self.gyro_scale + self._yaw_offset)

    def get_yaw_wrapped(self, fmt="raw", update=False):
        """读取折返到 (-180, 180] 或 [0, 360) 的航向角。"""
        y = self.get_yaw(update=update)
        if str(fmt).lower() == "360":
            return (y % 360.0 + 360.0) % 360.0
        return wrap_deg(y)

    def get_gyro_z(self, update=False):
        """读取缩放后 Z 轴角速度 (°/s)，逆时针为正；供防卡死监测调用。"""
        self._require_configured("读取 Z 轴角速度")
        if update:
            self.update()
        return float(self._core.gyro[2] * self.gyro_scale)

    def get_roll(self):
        self._require_configured("读取横滚角")
        return float(self._core.angle_x)

    def get_pitch(self):
        self._require_configured("读取俯仰角")
        return float(self._core.angle_y)

    def is_tilted(self, threshold_deg=45.0):
        self.update()
        th = abs(float(threshold_deg))
        return abs(self._core.angle_x) > th or abs(self._core.angle_y) > th

    def calibrate_manual_by_keys(
        self,
        target_deg=360.0,
        confirm_key=None,
        cancel_key=None,
        key_group=None,
        poll_ms=10,
        settle_ms=300,
        offset_samples=500,
        sleep_fn=None,
        is_confirm_pressed=None,
        is_cancel_pressed=None,
    ):
        """
        完全脱离轮子与电机的手动按直边校准陀螺仪比例系数：
          1. 将小车贴靠直尺/基准墙边，按下确认键触发零偏采集与起点归零；
          2. 人工原地手动旋转小车至目标角度 (如 +360° / -360° / ±90°) 并再次贴平直边；
          3. 再次按下确认键锁存原始角度并计算 gyro_scale = |target_deg| / |raw_delta|。
        """
        self._require_inited("手动校准比例系数")
        slp = sleep_fn or sleep_ms

        if is_confirm_pressed is None:
            if key_group is not None and confirm_key is not None:
                is_confirm_pressed = lambda: key_group.is_down(confirm_key)
            elif confirm_key is not None:
                from yg_base.keys import KeyRegistry
                is_confirm_pressed = lambda: KeyRegistry.is_pressed(confirm_key)
            else:
                raise RuntimeError("[MPU6050:%s] 手动校准必须提供 confirm_key 或 is_confirm_pressed 回调" % self.name)

        if is_cancel_pressed is None:
            if key_group is not None and cancel_key is not None:
                is_cancel_pressed = lambda: key_group.is_down(cancel_key)
            elif cancel_key is not None:
                from yg_base.keys import KeyRegistry
                is_cancel_pressed = lambda: KeyRegistry.is_pressed(cancel_key)
            else:
                is_cancel_pressed = lambda: False

        def _wait_press_release():
            while not is_confirm_pressed():
                if is_cancel_pressed():
                    return False
                slp(int(poll_ms))
            slp(max(10, int(poll_ms)))
            while is_confirm_pressed():
                if is_cancel_pressed():
                    return False
                slp(int(poll_ms))
            return True

        t0 = ticks_ms()
        print("[MPU6050:%s] 手动校准步骤1：将车身贴直边，按确认键校准零偏..." % self.name)
        if not _wait_press_release():
            if is_debug():
                log_action(
                    "MPU6050:" + self.name,
                    "calibrate_manual_by_keys",
                    "dt_ms=%d end=aborted" % ticks_diff(ticks_ms(), t0),
                )
            return {"ok": False, "aborted": True}

        self.calibrate_zero(calib_gyro=True, calib_acc=False, settle_ms=settle_ms, samples=offset_samples, sleep_fn=slp)
        raw_start = self.get_raw_yaw()
        print("[MPU6050:%s] 手动校准步骤2：请手动旋转 %r°，贴直边后按确认键结束..." % (self.name, target_deg))

        while not is_confirm_pressed():
            if is_cancel_pressed():
                if is_debug():
                    log_action(
                        "MPU6050:" + self.name,
                        "calibrate_manual_by_keys",
                        "dt_ms=%d end=aborted" % ticks_diff(ticks_ms(), t0),
                    )
                return {"ok": False, "aborted": True}
            self.update()
            slp(int(poll_ms))
        slp(max(10, int(poll_ms)))
        while is_confirm_pressed():
            self.update()
            slp(int(poll_ms))

        raw_end = self.get_raw_yaw()
        measured = raw_end - raw_start
        scale = calc_gyro_scale(target_deg, measured)
        self.gyro_scale = scale
        self._configured = True
        self.reset_yaw(float(target_deg))
        if is_debug():
            log_action(
                "MPU6050:" + self.name,
                "calibrate_manual_by_keys",
                "target=%.1f measured=%.2f scale=%.4f dt_ms=%d end=ok"
                % (float(target_deg), measured, scale, ticks_diff(ticks_ms(), t0)),
            )
        return {
            "ok": True,
            "aborted": False,
            "target_deg": float(target_deg),
            "measured_deg": round(measured, 3),
            "gyro_scale": scale,
        }

    def deinit(self):
        self._inited = False
        self._configured = False
        self._core = None
        self._i2c = None
        self._yaw_offset = 0.0
        release_i2c_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass
