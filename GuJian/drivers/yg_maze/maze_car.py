# -*- coding: utf-8 -*-
"""
yg_maze.maze_car —— DRV8837 无编码器履带迷宫车驱动 (MazeCar)
================================================================
对齐 yugege_motion_lab `maze-route-v1.0` / `maze-drv8837-v1.0` 实车基线：
  - 仅依赖 DRV8837 四态驱动（01/10/11 短路抱闸/00 滑行），不占用 PCNT 单元；
  - 直行与转向双套解耦映射（min_straight_*/scale_straight_* 与 min_turn_*/scale_turn_*），
    同时第 1 层 open_drive 彻底绕过死区与比例映射；
  - 严格前置参数组校验（tracks, straight_comp, heading_pid, turn_comp, turn_pd, antistall, tof_stop, imu）；
  - 完整移植连续展开角 P+D + 80ms/5°/s 卡死检测增压 (+4%/50ms, 上限 +22%, >=10°/s 清零) +
    两段式 TOF 防撞线性减速 + 连续帧防抖 + 近距溢出码 (12, 14) 抱闸 + 转弯前净空微退。
"""

from yg_hal.compat import clamp, ticks_ms, ticks_diff, sleep_ms
from yg_hal.drv8837 import DRV8837Channel
from yg_hal.calib_store import load_json, save_json
from yg_hal.debug_log import is_debug, log_action, log_edge
from yg_base.keys import KeyRegistry
from yg_base.tof050c import NEAR_OVERFLOW_CODES, CLEAR_CODES, FATAL_CODES


SIDES = ("L", "R")

_SIDE_ALIAS = {
    "L": "L", "LEFT": "L", "左": "L", "左履带": "L", "左轮": "L",
    "R": "R", "RIGHT": "R", "右": "R", "右履带": "R", "右轮": "R",
}

_CONFIG_HINTS = {
    "tracks": "init_track('L', ...) 与 init_track('R', ...)",
    "straight_comp": "set_straight_comp(...) 或 load_calib()",
    "heading_pid": "set_heading_pid(...) 或 load_calib()",
    "turn_comp": "set_turn_comp(...) 或 load_calib()",
    "turn_pd": "set_turn_pd(...) 或 load_calib()",
    "antistall": "set_antistall_cfg(...) 或 load_calib()",
    "tof_stop": "set_tof_stop_cfg(...) 或 load_calib()",
    "imu": "bind_imu(imu_obj)",
}


def _norm_side(side):
    k = str(side or "").strip().upper()
    if k in _SIDE_ALIAS:
        return _SIDE_ALIAS[k]
    raw = str(side or "").strip()
    if raw in _SIDE_ALIAS:
        return _SIDE_ALIAS[raw]
    raise ValueError("履带位置仅支持 'L' | 'R'，收到 %r" % (side,))


def _step_ramp_val(cur, target, step):
    if cur < target:
        nxt = cur + step
        return target if nxt > target else nxt
    if cur > target:
        nxt = cur - step
        return target if nxt < target else nxt
    return target


def _map_track_pwm(raw_pct, min_dz, scale, stop_thresh=0.5):
    """分段死区底速保底 + 左右比例系数映射: sign * max(min_dz, |raw * scale|)。"""
    if abs(raw_pct) <= stop_thresh:
        return 0.0
    mag = abs(raw_pct) * float(scale)
    if mag < float(min_dz):
        mag = float(min_dz)
    if mag > 100.0:
        mag = 100.0
    return mag if raw_pct > 0.0 else -mag


class MazeCar(object):
    """DRV8837 迷宫履带车独立驱动类（多实例、严格分组校验与零后台 PID 定时器）。"""

    def __init__(self, name="default", ticks_ms_fn=None, ticks_diff_fn=None, sleep_ms_fn=None):
        self.name = str(name or "default")
        self._tms = ticks_ms_fn or ticks_ms
        self._tdiff = ticks_diff_fn or ticks_diff
        self._slp = sleep_ms_fn or sleep_ms

        self._tracks = {}
        self._track_meta = {}
        self._imu = None
        self._configured_groups = set()
        self._heading_i_term = 0.0

        # 直行套件 (straight_comp + heading_pid)
        self.min_straight_l = 38.0
        self.min_straight_r = 34.0
        self.scale_straight_l = 1.0
        self.scale_straight_r = 0.92
        self.straight_base_pct = 60.0
        self.straight_ramp_pct_s = 120.0

        self.heading_kp = 2.0
        self.heading_ki = 0.4
        self.heading_kd = 0.05
        self.heading_i_clamp = 15.0
        self.heading_max_corr = 30.0
        self.low_speed_floor = 0.4

        # 转向套件 (turn_comp + turn_pd + antistall)
        self.min_turn_l = 45.0
        self.min_turn_r = 45.0
        self.scale_turn_l = 1.0
        self.scale_turn_r = 0.93
        self.turn_max_pct = 68.0
        self.turn_ramp_pct_s = 180.0

        self.turn_kp = 2.3
        self.turn_kd = 0.12
        self.turn_tol_deg = 1.0
        self.turn_settle_ms = 150
        self.turn_timeout_ms = 4500

        self.stall_gz_thresh_dps = 5.0
        self.stall_recover_gz_dps = 10.0
        self.stall_trigger_ms = 80
        self.stall_boost_step_pct = 4.0
        self.stall_boost_interval_ms = 50
        self.stall_boost_max_pct = 22.0

        # TOF 防撞与转弯净空微退套件 (tof_stop)
        self.stop_mm = 21
        self.decel_start_mm = 140
        self.cruise_pct = 60.0
        self.consecutive_hits = 2
        self.min_clear_mm = 18
        self.backoff_target_mm = 20
        self.backoff_pct = 44.0
        self.straight_timeout_ms = 8000
        self.backoff_timeout_ms = 1500
        self.err_streak_limit = 15

    def get_configured_groups(self):
        return sorted(self._configured_groups)

    def _require_side(self, side, action="单履带操作"):
        s = _norm_side(side)
        ch = self._tracks.get(s)
        if ch is None:
            raise RuntimeError(
                "[MazeCar:%s] 履带 %s 尚未初始化 (%s 失败)，请先调用 init_track('%s', ...)"
                % (self.name, s, action, s)
            )
        return s, ch

    def _require_groups(self, groups, action="迷宫车控制"):
        missing = [g for g in groups if g not in self._configured_groups]
        if missing:
            extra = ""
            if "tracks" in missing:
                lack = [s for s in SIDES if s not in self._tracks]
                extra = " [缺少履带: %s]" % (", ".join(lack))
            hints = "; ".join("%s (%s)" % (g, _CONFIG_HINTS[g]) for g in missing)
            raise RuntimeError(
                "[MazeCar:%s] %s 失败：缺少前置配置 %s%s，请先完成: %s"
                % (self.name, action, ", ".join(missing), extra, hints)
            )
        if "imu" in groups:
            if self._imu is None or not self._imu.is_ready():
                raise RuntimeError("[MazeCar:%s] %s 失败：陀螺仪尚未 init()" % (self.name, action))
            if not self._imu.is_configured():
                raise RuntimeError(
                    "[MazeCar:%s] %s 失败：MPU6050 尚未配置比例系数/方向，请先调用 imu.configure(gyro_scale=..., upside_down=...)"
                    % (self.name, action)
                )

    def _validate_tof(self, tof, action="TOF 测距"):
        if tof is None or not hasattr(tof, "read_sample"):
            raise RuntimeError("[MazeCar:%s] %s 失败：必须显式传入有效的 TOF050C 对象" % (self.name, action))
        if hasattr(tof, "is_ready") and not tof.is_ready():
            raise RuntimeError("[MazeCar:%s] %s 失败：传入的 TOF050C 尚未完成 init()" % (self.name, action))
        if hasattr(tof, "_configured") and not tof._configured:
            raise RuntimeError(
                "[MazeCar:%s] %s 失败：传入的 TOF050C 尚未调用 configure(scaling=..., offset_mm=...)"
                % (self.name, action)
            )

    def _stop_checker(self, stop_key):
        return KeyRegistry.resolve_checker(stop_key)

    def _read_imu(self):
        self._imu.update()
        return float(self._imu.get_yaw()), float(self._imu.get_gyro_z())

    # ------------------------------------------------------------------
    # 硬件初始化与全量显式参数配置
    # ------------------------------------------------------------------
    def init_track(
        self,
        side,
        in1,
        in2,
        motor_dir=1,
        decay="slow",
        slow_decay=None,
        freq=25000,
        pwm_factory=None,
        pwm_cls=None,
        pin_cls=None,
    ):
        """显式初始化 DRV8837 左右履带引脚 ('L'|'R')，配齐双履带后点亮 'tracks'。"""
        s = _norm_side(side)
        mdir = 1 if int(motor_dir) >= 0 else -1
        if slow_decay is not None:
            sd = bool(slow_decay)
        elif isinstance(decay, bool):
            sd = decay
        else:
            d_str = str(decay or "slow").lower().strip()
            if d_str not in ("slow", "fast"):
                raise ValueError("[MazeCar:%s] decay 仅支持 'slow' 或 'fast'，收到 %r" % (self.name, decay))
            sd = (d_str == "slow")

        old = self._tracks.pop(s, None)
        if old is not None:
            old.deinit()
        self._configured_groups.discard("tracks")

        ch = DRV8837Channel(name="maze_%s_%s" % (self.name, s))
        ch.init(
            in1=in1,
            in2=in2,
            freq=freq,
            direction=mdir,
            slow_decay=sd,
            pwm_factory=pwm_factory,
            pwm_cls=pwm_cls,
            pin_cls=pin_cls,
        )
        self._tracks[s] = ch
        self._track_meta[s] = {
            "in1": int(in1),
            "in2": int(in2),
            "motor_dir": mdir,
            "slow_decay": sd,
        }
        if all(k in self._tracks for k in SIDES):
            self._configured_groups.add("tracks")
        return True

    def bind_imu(self, imu_obj):
        if imu_obj is None or not hasattr(imu_obj, "get_yaw") or not hasattr(imu_obj, "get_gyro_z"):
            raise TypeError("[MazeCar:%s] bind_imu 需要有效的 MPU6050 对象" % self.name)
        if not imu_obj.is_ready():
            raise RuntimeError("[MazeCar:%s] 绑定陀螺仪失败：请先调用 imu.init(...)" % self.name)
        self._imu = imu_obj
        self._configured_groups.add("imu")
        return True

    def set_straight_comp(
        self,
        min_straight_l=38.0,
        min_straight_r=34.0,
        scale_straight_l=1.0,
        scale_straight_r=0.92,
        straight_base_pct=60.0,
        straight_ramp_pct_s=120.0,
    ):
        """配置直行专用履带静摩擦死区与左右推力补偿系数（与转向完全解耦）。"""
        self.min_straight_l = clamp(float(min_straight_l), 0.0, 95.0)
        self.min_straight_r = clamp(float(min_straight_r), 0.0, 95.0)
        self.scale_straight_l = clamp(float(scale_straight_l), 0.1, 2.0)
        self.scale_straight_r = clamp(float(scale_straight_r), 0.1, 2.0)
        self.straight_base_pct = clamp(float(straight_base_pct), 5.0, 100.0)
        self.straight_ramp_pct_s = max(0.0, float(straight_ramp_pct_s))
        self._configured_groups.add("straight_comp")
        return True

    def set_heading_pid(
        self,
        heading_kp=2.0,
        heading_ki=0.4,
        heading_kd=0.05,
        heading_i_clamp=15.0,
        heading_max_corr=30.0,
        low_speed_floor=0.4,
    ):
        """配置直行与倒车共享航向 PI(D) 增益与抗风车参数。"""
        self.heading_kp = max(0.0, float(heading_kp))
        self.heading_ki = max(0.0, float(heading_ki))
        self.heading_kd = max(0.0, float(heading_kd))
        self.heading_i_clamp = max(0.0, float(heading_i_clamp))
        self.heading_max_corr = max(0.0, float(heading_max_corr))
        self.low_speed_floor = clamp(float(low_speed_floor), 0.1, 1.0)
        self._configured_groups.add("heading_pid")
        return True

    def set_turn_comp(
        self,
        min_turn_l=45.0,
        min_turn_r=45.0,
        scale_turn_l=1.0,
        scale_turn_r=0.93,
        turn_max_pct=68.0,
        turn_ramp_pct_s=180.0,
    ):
        """配置转向专用动摩擦底速、推力补偿比例与上限。"""
        self.min_turn_l = clamp(float(min_turn_l), 0.0, 95.0)
        self.min_turn_r = clamp(float(min_turn_r), 0.0, 95.0)
        self.scale_turn_l = clamp(float(scale_turn_l), 0.1, 2.0)
        self.scale_turn_r = clamp(float(scale_turn_r), 0.1, 2.0)
        self.turn_max_pct = clamp(float(turn_max_pct), 10.0, 100.0)
        self.turn_ramp_pct_s = max(0.0, float(turn_ramp_pct_s))
        self._configured_groups.add("turn_comp")
        return True

    def set_turn_pd(
        self,
        turn_kp=2.3,
        turn_kd=0.12,
        turn_tol_deg=1.0,
        turn_settle_ms=150,
        turn_timeout_ms=4500,
    ):
        """配置连续展开角原地转向外环 P+D 增益与到位容差。"""
        self.turn_kp = max(0.1, float(turn_kp))
        self.turn_kd = max(0.0, float(turn_kd))
        self.turn_tol_deg = max(0.1, float(turn_tol_deg))
        self.turn_settle_ms = max(20, int(turn_settle_ms))
        self.turn_timeout_ms = max(300, int(turn_timeout_ms))
        self._configured_groups.add("turn_pd")
        return True

    def set_antistall_cfg(
        self,
        stall_gz_thresh_dps=5.0,
        stall_recover_gz_dps=10.0,
        stall_trigger_ms=80,
        stall_boost_step_pct=4.0,
        stall_boost_interval_ms=50,
        stall_boost_max_pct=22.0,
    ):
        """配置转向防卡死监测阈值与步进增压恢复策略。"""
        self.stall_gz_thresh_dps = max(0.5, float(stall_gz_thresh_dps))
        self.stall_recover_gz_dps = max(self.stall_gz_thresh_dps, float(stall_recover_gz_dps))
        self.stall_trigger_ms = max(10, int(stall_trigger_ms))
        self.stall_boost_step_pct = max(0.5, float(stall_boost_step_pct))
        self.stall_boost_interval_ms = max(10, int(stall_boost_interval_ms))
        self.stall_boost_max_pct = max(0.0, float(stall_boost_max_pct))
        self._configured_groups.add("antistall")
        return True

    def set_tof_stop_cfg(
        self,
        stop_mm=21,
        decel_start_mm=140,
        cruise_pct=60.0,
        consecutive_hits=2,
        min_clear_mm=18,
        backoff_target_mm=20,
        backoff_pct=44.0,
        timeout_ms=8000,
        backoff_timeout_ms=1500,
        err_streak_limit=15,
    ):
        """配置两段线性减速、防撞到距连续帧阈值、以及转弯前净空微退参数。"""
        self.stop_mm = max(0, int(stop_mm))
        self.decel_start_mm = max(self.stop_mm + 20, int(decel_start_mm))
        self.cruise_pct = clamp(float(cruise_pct), 5.0, 100.0)
        self.consecutive_hits = max(1, int(consecutive_hits))
        self.min_clear_mm = max(1, int(min_clear_mm))
        self.backoff_target_mm = max(self.min_clear_mm, int(backoff_target_mm))
        self.backoff_pct = clamp(float(backoff_pct), 5.0, 100.0)
        self.straight_timeout_ms = max(300, int(timeout_ms))
        self.backoff_timeout_ms = max(200, int(backoff_timeout_ms))
        self.err_streak_limit = max(1, int(err_streak_limit))
        self._configured_groups.add("tof_stop")
        return True

    def save_calib(self, path):
        payload = {
            "calib_type": "2wd_drv8837",
            "chassis": "drv8837",
            "driver_chip": "drv8837",
            "motor_dir": {s: self._track_meta[s]["motor_dir"] for s in SIDES if s in self._track_meta},
            "slow_decay": all(self._track_meta[s]["slow_decay"] for s in self._track_meta) if self._track_meta else True,
        }
        if "straight_comp" in self._configured_groups:
            payload.update({
                "min_straight_l": self.min_straight_l,
                "min_straight_r": self.min_straight_r,
                "scale_straight_l": self.scale_straight_l,
                "scale_straight_r": self.scale_straight_r,
                "straight_base_pct": self.straight_base_pct,
                "straight_ramp_pct_s": self.straight_ramp_pct_s,
            })
        if "heading_pid" in self._configured_groups:
            payload.update({
                "heading_kp": self.heading_kp,
                "heading_ki": self.heading_ki,
                "heading_kd": self.heading_kd,
                "heading_i_clamp": self.heading_i_clamp,
                "heading_max_corr": self.heading_max_corr,
                "low_speed_floor": self.low_speed_floor,
            })
        if "turn_comp" in self._configured_groups:
            payload.update({
                "min_turn_l": self.min_turn_l,
                "min_turn_r": self.min_turn_r,
                "scale_turn_l": self.scale_turn_l,
                "scale_turn_r": self.scale_turn_r,
                "turn_max_pct": self.turn_max_pct,
                "turn_ramp_pct_s": self.turn_ramp_pct_s,
            })
        if "turn_pd" in self._configured_groups:
            payload.update({
                "turn_kp": self.turn_kp,
                "turn_kd": self.turn_kd,
                "turn_tol_deg": self.turn_tol_deg,
                "turn_settle_ms": self.turn_settle_ms,
                "turn_timeout_ms": self.turn_timeout_ms,
            })
        if "antistall" in self._configured_groups:
            payload["antistall"] = {
                "stall_gz_thresh_dps": self.stall_gz_thresh_dps,
                "stall_recover_gz_dps": self.stall_recover_gz_dps,
                "stall_trigger_ms": self.stall_trigger_ms,
                "stall_boost_step_pct": self.stall_boost_step_pct,
                "stall_boost_interval_ms": self.stall_boost_interval_ms,
                "stall_boost_max_pct": self.stall_boost_max_pct,
            }
        if "tof_stop" in self._configured_groups:
            payload["tof_stop"] = {
                "stop_mm": self.stop_mm,
                "decel_start_mm": self.decel_start_mm,
                "cruise_pct": self.cruise_pct,
                "consecutive_hits": self.consecutive_hits,
                "min_clear_mm": self.min_clear_mm,
                "backoff_target_mm": self.backoff_target_mm,
                "backoff_pct": self.backoff_pct,
                "timeout_ms": self.straight_timeout_ms,
                "backoff_timeout_ms": self.backoff_timeout_ms,
                "err_streak_limit": self.err_streak_limit,
            }
        return save_json(path, payload, merge=False)

    def load_calib(self, path):
        data = load_json(path)
        md = data.get("motor_dir")
        sd = data.get("slow_decay")
        for s in SIDES:
            if s in self._tracks:
                ch = self._tracks[s]
                ndir = int(md[s]) if (isinstance(md, dict) and s in md) else ch.direction
                nsd = bool(sd) if sd is not None else ch.slow_decay
                ch.configure(direction=ndir, slow_decay=nsd)

        if "min_straight_l" in data and "min_straight_r" in data:
            self.set_straight_comp(
                min_straight_l=data["min_straight_l"],
                min_straight_r=data["min_straight_r"],
                scale_straight_l=data.get("scale_straight_l", data.get("scale_l", 1.0)),
                scale_straight_r=data.get("scale_straight_r", data.get("scale_r", 0.92)),
                straight_base_pct=data.get("straight_base_pct", 60.0),
                straight_ramp_pct_s=data.get("straight_ramp_pct_s", 120.0),
            )
        if "heading_kp" in data:
            self.set_heading_pid(
                heading_kp=data["heading_kp"],
                heading_ki=data.get("heading_ki", 0.4),
                heading_kd=data.get("heading_kd", 0.05),
                heading_i_clamp=data.get("heading_i_clamp", 15.0),
                heading_max_corr=data.get("heading_max_corr", 30.0),
                low_speed_floor=data.get("low_speed_floor", 0.4),
            )
        if "min_turn_l" in data and "min_turn_r" in data:
            self.set_turn_comp(
                min_turn_l=data["min_turn_l"],
                min_turn_r=data["min_turn_r"],
                scale_turn_l=data.get("scale_turn_l", data.get("scale_l", 1.0)),
                scale_turn_r=data.get("scale_turn_r", data.get("scale_r", 0.93)),
                turn_max_pct=data.get("turn_max_pct", 68.0),
                turn_ramp_pct_s=data.get("turn_ramp_pct_s", 180.0),
            )
        if "turn_kp" in data:
            self.set_turn_pd(
                turn_kp=data["turn_kp"],
                turn_kd=data.get("turn_kd", 0.12),
                turn_tol_deg=data.get("turn_tol_deg", 1.0),
                turn_settle_ms=data.get("turn_settle_ms", 150),
                turn_timeout_ms=data.get("turn_timeout_ms", 4500),
            )
        if isinstance(data.get("antistall"), dict):
            self.set_antistall_cfg(**data["antistall"])
        elif "stall_trigger_ms" in data or "stall_gz_thresh_dps" in data:
            self.set_antistall_cfg(
                stall_gz_thresh_dps=data.get("stall_gz_thresh_dps", 5.0),
                stall_recover_gz_dps=data.get("stall_recover_gz_dps", 10.0),
                stall_trigger_ms=data.get("stall_trigger_ms", 80),
                stall_boost_step_pct=data.get("stall_boost_step_pct", 4.0),
                stall_boost_interval_ms=data.get("stall_boost_interval_ms", 50),
                stall_boost_max_pct=data.get("stall_boost_max_pct", 22.0),
            )
        if isinstance(data.get("tof_stop"), dict):
            self.set_tof_stop_cfg(**data["tof_stop"])
        elif "stop_mm" in data or "decel_start_mm" in data or "tof_stop_mm" in data:
            self.set_tof_stop_cfg(
                stop_mm=data.get("stop_mm", data.get("tof_stop_mm", 21)),
                decel_start_mm=data.get("decel_start_mm", 140),
                cruise_pct=data.get("cruise_pct", data.get("straight_base_pct", 60.0)),
                consecutive_hits=data.get("consecutive_hits", 2),
                min_clear_mm=data.get("min_clear_mm", 18),
                backoff_target_mm=data.get("backoff_target_mm", 20),
                backoff_pct=data.get("backoff_pct", 44.0),
            )
        return data

    # ------------------------------------------------------------------
    # 第 1 层：纯开环控制（绕过所有死区/比例映射，仅需 tracks）
    # ------------------------------------------------------------------
    def _open_drive_raw(self, l_pct, r_pct):
        lp = clamp(float(l_pct), -100.0, 100.0)
        rp = clamp(float(r_pct), -100.0, 100.0)
        self._tracks["L"].set_pct(lp)
        self._tracks["R"].set_pct(rp)
        return (lp, rp)

    def open_drive(self, l_pct, r_pct):
        """原生开环直驱 (-100~+100%)，完全绕过死区补偿与比例映射。"""
        self._require_groups(("tracks",), "开环直驱")
        lp, rp = self._open_drive_raw(l_pct, r_pct)
        if is_debug():
            log_edge(
                "MazeCar:" + self.name,
                ("open_drive", round(lp, 1), round(rp, 1)),
                lambda: "l=%.1f r=%.1f" % (lp, rp),
            )
        return (lp, rp)

    def open_move(self, direction, pct):
        self._require_groups(("tracks",), "开环方向移动")
        d = str(direction or "").lower().strip()
        p = clamp(abs(float(pct)), 0.0, 100.0)
        if d in ("fwd", "forward", "前", "前进"):
            out = self._open_drive_raw(p, p)
        elif d in ("bwd", "backward", "后", "后退"):
            out = self._open_drive_raw(-p, -p)
        elif d in ("left", "ccw", "左", "左转", "逆时针"):
            out = self._open_drive_raw(-p, p)
        elif d in ("right", "cw", "右", "右转", "顺时针"):
            out = self._open_drive_raw(p, -p)
        else:
            raise ValueError("[MazeCar:%s] 不支持的方向: %r" % (self.name, direction))
        if is_debug():
            log_edge(
                "MazeCar:" + self.name,
                ("open_move", d, round(p, 1)),
                lambda: "dir=%s pct=%.1f" % (d, p),
            )
        return out

    def _stop_raw(self, brake=True):
        for ch in self._tracks.values():
            ch.stop(brake=bool(brake))

    def stop(self, brake=True):
        """DRV8837 11 短路抱闸 (brake=True) 或 00 高阻滑行 (brake=False)。"""
        brk = bool(brake)
        self._stop_raw(brake=brk)
        if is_debug():
            log_edge("MazeCar:" + self.name, ("stop", brk), lambda: "brake=%s" % brk)

    def test_track_open(self, side, pct):
        _, ch = self._require_side(side, "单履带开环点动")
        ch.set_pct(pct)
        return True

    # ------------------------------------------------------------------
    # 第 2 层：陀螺仪航向保持 + 连续展开角防卡死转向
    # ------------------------------------------------------------------
    def reset_heading_integral(self):
        self._heading_i_term = 0.0

    def _step_heading_drive(self, ramp_pct, dt_s, yaw, gz, goal_yaw):
        if abs(ramp_pct) <= 0.5:
            self._stop_raw(brake=True)
            return 0.0, 0.0, 0.0, 0.0

        err = float(goal_yaw) - yaw
        p_d = self.heading_kp * err - self.heading_kd * gz
        raw_pi = p_d + self._heading_i_term
        if self.heading_ki > 0.0 and abs(err) < 20.0:
            if abs(raw_pi) < self.heading_max_corr or (err * self._heading_i_term < 0.0):
                self._heading_i_term = clamp(
                    self._heading_i_term + self.heading_ki * err * dt_s,
                    -self.heading_i_clamp,
                    self.heading_i_clamp,
                )
        elif self.heading_ki <= 0.0:
            self._heading_i_term = 0.0

        corr = clamp(p_d + self._heading_i_term, -self.heading_max_corr, self.heading_max_corr)
        h_scale = clamp(abs(ramp_pct) / 25.0, self.low_speed_floor, 1.0)
        eff_corr = corr * h_scale

        out_l = _map_track_pwm(ramp_pct - eff_corr, self.min_straight_l, self.scale_straight_l, 0.5)
        out_r = _map_track_pwm(ramp_pct + eff_corr, self.min_straight_r, self.scale_straight_r, 0.5)
        self._open_drive_raw(out_l, out_r)
        return err, eff_corr, out_l, out_r

    def step_heading(self, pct, target_yaw=0.0, dt_s=0.02, reset_integral=False):
        """单拍航向 PI(D) 纠偏步进（使用 straight_comp 映射，适合用户主循环自由拼装）。"""
        self._require_groups(("tracks", "straight_comp", "heading_pid", "imu"), "单步航向控制")
        if reset_integral:
            self._heading_i_term = 0.0
        p = float(pct)
        ty = float(target_yaw)
        yaw, gz = self._read_imu()
        err, eff_corr, out_l, out_r = self._step_heading_drive(
            p, max(0.001, float(dt_s)), yaw, gz, ty
        )
        if is_debug():
            log_edge(
                "MazeCar:" + self.name,
                ("step_heading", round(p, 1), round(ty, 1)),
                lambda: "pct=%.1f tgt=%.1f" % (p, ty),
            )
        return {
            "yaw_deg": yaw,
            "gz_dps": gz,
            "err_deg": err,
            "eff_corr": eff_corr,
            "out_l": out_l,
            "out_r": out_r,
        }

    def drive_heading_time(
        self,
        direction,
        pct,
        duration_ms=1000,
        target_yaw=None,
        stop_key=None,
        loop_ms=15,
        ramp_down=True,
    ):
        """定时航向保持直行/倒车（启动清零积分，11 短路刹车收尾）。"""
        self._require_groups(("tracks", "straight_comp", "heading_pid", "imu"), "定时航向闭环")
        chk_stop = self._stop_checker(stop_key)
        d = str(direction or "fwd").lower().strip()
        if d in ("fwd", "forward", "前", "前进"):
            sgn = 1.0
        elif d in ("bwd", "backward", "后", "后退"):
            sgn = -1.0
        else:
            raise ValueError("[MazeCar:%s] drive_heading_time 仅支持 fwd / bwd，收到 %r" % (self.name, direction))

        goal_base = sgn * clamp(abs(float(pct)), 0.0, 100.0)
        self._heading_i_term = 0.0
        cur_yaw, _ = self._read_imu()
        goal_yaw = cur_yaw if target_yaw is None else float(target_yaw)

        ramp_pct = 0.0
        end_reason = "ok"
        t0 = self._tms()
        t_prev = t0
        try:
            while self._tdiff(self._tms(), t0) < max(1, int(duration_ms)):
                if chk_stop():
                    end_reason = "aborted"
                    break
                now = self._tms()
                dt_ms = max(1, self._tdiff(now, t_prev))
                t_prev = now
                dt_s = min(dt_ms, 100) / 1000.0
                yaw, gz = self._read_imu()
                if self.straight_ramp_pct_s > 0.0:
                    ramp_pct = _step_ramp_val(ramp_pct, goal_base, self.straight_ramp_pct_s * dt_s)
                else:
                    ramp_pct = goal_base
                self._step_heading_drive(ramp_pct, dt_s, yaw, gz, goal_yaw)
                self._slp(int(loop_ms))
        finally:
            if ramp_down and end_reason == "ok" and self.straight_ramp_pct_s > 0.0 and abs(ramp_pct) > 1.0:
                t_dec = self._tms()
                while abs(ramp_pct) > 0.6 and self._tdiff(self._tms(), t_dec) < 1500:
                    now = self._tms()
                    dt_ms = max(1, self._tdiff(now, t_prev))
                    t_prev = now
                    dt_s = min(dt_ms, 100) / 1000.0
                    yaw, gz = self._read_imu()
                    ramp_pct = _step_ramp_val(ramp_pct, 0.0, self.straight_ramp_pct_s * dt_s)
                    self._step_heading_drive(ramp_pct, dt_s, yaw, gz, goal_yaw)
                    self._slp(int(loop_ms))
            self._stop_raw(brake=True)

        end_yaw, _ = self._read_imu()
        if is_debug():
            log_action(
                "MazeCar:" + self.name,
                "drive_heading_time",
                "dir=%s pct=%.1f tgt=%.1f end_yaw=%.2f err=%.2f dt_ms=%d end=%s"
                % (d, abs(goal_base), goal_yaw, end_yaw, goal_yaw - end_yaw, self._tdiff(self._tms(), t0), end_reason),
            )
        return {
            "ok": end_reason == "ok",
            "aborted": end_reason == "aborted",
            "end_reason": end_reason,
            "goal_yaw_deg": round(goal_yaw, 2),
            "end_yaw_deg": round(end_yaw, 2),
        }

    def turn(
        self,
        mode,
        angle_deg,
        max_pct=None,
        stop_key=None,
        tol_deg=None,
        settle_ms=None,
        timeout_ms=None,
        loop_ms=10,
        _log_action="turn",
    ):
        """
        连续展开角 P+D 原地定角转向 ('rel'/'abs') + 防卡死微调增压 + 11 短路抱闸：
          - |err| > tol 且 |gz| < 5°/s 持续 > 80ms -> 每 50ms +4% (最高 +22%);
          - 一旦 |gz| >= 10°/s 立即清零 stall_boost 防冲过头。
        """
        self._require_groups(("tracks", "turn_comp", "turn_pd", "antistall", "imu"), "迷宫原地转向")
        chk_stop = self._stop_checker(stop_key)
        m = str(mode or "rel").lower().strip()
        init_yaw, _ = self._read_imu()
        goal_yaw = (init_yaw + float(angle_deg)) if m in ("rel", "relative", "相对") else float(angle_deg)
        turn_sign = 1.0 if (goal_yaw - init_yaw) >= 0.0 else -1.0

        p_max = clamp(float(self.turn_max_pct if max_pct is None else max_pct), 10.0, 100.0)
        tol = self.turn_tol_deg if tol_deg is None else abs(float(tol_deg))
        s_hold = self.turn_settle_ms if settle_ms is None else max(20, int(settle_ms))
        t_lim = self.turn_timeout_ms if timeout_ms is None else max(300, int(timeout_ms))

        ramp_cap = min(p_max, max(self.min_turn_l, self.min_turn_r))
        in_tol_ms = 0
        stall_ms = 0
        stall_boost = 0.0
        peak_stall_boost = 0.0
        max_overshoot = 0.0
        peak_pwm = 0.0
        last_yaw = init_yaw
        reason = "timeout"

        t_start = self._tms()
        t_prev = t_start
        try:
            while True:
                now = self._tms()
                if self._tdiff(now, t_start) >= t_lim:
                    reason = "timeout"
                    break
                if chk_stop():
                    reason = "aborted"
                    break

                dt_ms = self._tdiff(now, t_prev)
                if dt_ms <= 0:
                    dt_ms = int(loop_ms)
                t_prev = now
                dt_s = min(dt_ms, 100) / 1000.0

                yaw, gz = self._read_imu()
                last_yaw = yaw
                err = goal_yaw - yaw
                ov = turn_sign * (yaw - goal_yaw)
                if ov > max_overshoot:
                    max_overshoot = ov

                if abs(err) <= tol:
                    self._stop_raw(brake=True)
                    stall_ms = 0
                    stall_boost = 0.0
                    in_tol_ms += dt_ms
                    if in_tol_ms >= s_hold:
                        reason = "ok"
                        break
                else:
                    in_tol_ms = 0
                    dir_s = 1.0 if err >= 0.0 else -1.0
                    if self.turn_ramp_pct_s > 0.0:
                        ramp_cap = min(p_max, ramp_cap + self.turn_ramp_pct_s * dt_s)
                    else:
                        ramp_cap = p_max

                    pd_out = self.turn_kp * err - self.turn_kd * gz
                    mag = dir_s * pd_out
                    if mag <= 1.0:
                        self._stop_raw(brake=True)
                        stall_ms = 0
                        stall_boost = 0.0
                    else:
                        if abs(gz) < self.stall_gz_thresh_dps:
                            stall_ms += dt_ms
                            if stall_ms > self.stall_trigger_ms:
                                steps_cnt = 1 + (stall_ms - self.stall_trigger_ms - 1) // self.stall_boost_interval_ms
                                stall_boost = min(self.stall_boost_max_pct, steps_cnt * self.stall_boost_step_pct)
                                if stall_boost > peak_stall_boost:
                                    peak_stall_boost = stall_boost
                        elif abs(gz) >= self.stall_recover_gz_dps:
                            stall_ms = 0
                            stall_boost = 0.0

                        eff_min_l = min(p_max, self.min_turn_l + stall_boost)
                        eff_min_r = min(p_max, self.min_turn_r + stall_boost)
                        eff_cap = max(ramp_cap, eff_min_l, eff_min_r)
                        cmd_mag = clamp(mag + stall_boost, 0.0, eff_cap)
                        spin_cmd = dir_s * cmd_mag
                        out_l = _map_track_pwm(-spin_cmd, eff_min_l, self.scale_turn_l, 1.0)
                        out_r = _map_track_pwm(spin_cmd, eff_min_r, self.scale_turn_r, 1.0)
                        self._open_drive_raw(out_l, out_r)
                        peak_pwm = max(peak_pwm, abs(out_l), abs(out_r))

                self._slp(int(loop_ms))
        finally:
            self._stop_raw(brake=True)

        if is_debug():
            log_action(
                "MazeCar:" + self.name,
                _log_action,
                "mode=%s tgt=%.1f end_yaw=%.2f err=%.2f dt_ms=%d boost=%.1f end=%s"
                % (m, goal_yaw, last_yaw, goal_yaw - last_yaw, self._tdiff(self._tms(), t_start), peak_stall_boost, reason),
            )
        return {
            "ok": reason == "ok",
            "aborted": reason == "aborted",
            "end_reason": reason,
            "goal_yaw_deg": round(goal_yaw, 2),
            "end_yaw_deg": round(last_yaw, 2),
            "angle_err_deg": round(goal_yaw - last_yaw, 2),
            "overshoot_deg": round(max_overshoot, 2),
            "peak_boost_pct": round(peak_stall_boost, 1),
            "peak_pwm_pct": round(peak_pwm, 1),
        }

    def snap_cardinal(self, stop_key=None, max_pct=None):
        """对齐当前连续展开角到最近的 90° 正交基准角 (0, ±90, ±180, ...)。"""
        self._require_groups(("tracks", "turn_comp", "turn_pd", "antistall", "imu"), "正交吸附对齐")
        cur_yaw, _ = self._read_imu()
        cardinal_yaw = round(cur_yaw / 90.0) * 90.0
        return self.turn("abs", cardinal_yaw, max_pct=max_pct, stop_key=stop_key, _log_action="snap_cardinal")

    # ------------------------------------------------------------------
    # 第 3 能力层：TOF 联动直行两段线性减速 / 2cm 抱闸 / 转弯微退避让
    # ------------------------------------------------------------------
    def _compute_straight_goal_pct(self, cruise, floor_pct, last_tof, stop_mm, decel_mm):
        abs_cruise = abs(float(cruise))
        if last_tof is None or last_tof > decel_mm:
            return abs_cruise
        eff_floor = min(abs_cruise, float(floor_pct))
        span = max(1.0, float(decel_mm) - float(stop_mm))
        frac = clamp((float(last_tof) - float(stop_mm)) / span, 0.0, 1.0)
        return eff_floor + (abs_cruise - eff_floor) * frac

    def drive_until_tof(
        self,
        tof,
        pct=None,
        stop_mm=None,
        decel_start_mm=None,
        target_yaw=None,
        timeout_ms=None,
        stop_key=None,
        loop_ms=15,
    ):
        """
        TOF 联动航向锁定前进：
          > decel_start_mm 按 cruise_pct 巡航；进入减速区线性减速至履带死区附近；
          连续 consecutive_hits 帧 <= stop_mm 或近距溢出码 (12, 14) 立即 DRV8837 11 短路抱闸。
        """
        self._require_groups(("tracks", "straight_comp", "heading_pid", "tof_stop", "imu"), "TOF 定距前停")
        self._validate_tof(tof, "TOF 定距前停")
        chk_stop = self._stop_checker(stop_key)

        cruise = clamp(abs(float(self.cruise_pct if pct is None else pct)), 5.0, 100.0)
        eff_stop = max(0, int(self.stop_mm if stop_mm is None else stop_mm))
        eff_decel = max(float(eff_stop) + 20.0, float(self.decel_start_mm if decel_start_mm is None else decel_start_mm))
        t_lim = int(self.straight_timeout_ms if timeout_ms is None else timeout_ms)

        floor_pct = min(
            self.min_straight_l / max(self.scale_straight_l, 1e-6),
            self.min_straight_r / max(self.scale_straight_r, 1e-6),
        )

        self._heading_i_term = 0.0
        init_yaw, _ = self._read_imu()
        goal_yaw = init_yaw if target_yaw is None else float(target_yaw)

        ramp_pct = 0.0
        last_yaw = init_yaw
        last_tof = None
        last_tof_status = None
        tof_hits = 0
        tof_err_streak = 0
        stop_trigger = "none"
        reason = "timeout"

        t_start = self._tms()
        t_prev = t_start
        tick = 0
        try:
            while True:
                now = self._tms()
                if self._tdiff(now, t_start) >= t_lim:
                    reason = "timeout"
                    break
                if chk_stop():
                    reason = "aborted"
                    break

                dt_ms = self._tdiff(now, t_prev)
                if dt_ms <= 0:
                    dt_ms = int(loop_ms)
                t_prev = now
                dt_s = min(dt_ms, 100) / 1000.0

                yaw, gz = self._read_imu()
                last_yaw = yaw

                if last_tof is None or last_tof <= eff_decel + 60 or (tick % 2 == 0):
                    dist_mm, status = tof.read_sample(timeout_ms=80)
                    last_tof_status = status
                    if dist_mm < 0 or status in FATAL_CODES:
                        tof_err_streak += 1
                        if tof_err_streak >= self.err_streak_limit:
                            reason = "tof_read_error"
                            break
                    elif status in NEAR_OVERFLOW_CODES:
                        self._stop_raw(brake=True)
                        reason = "ok"
                        stop_trigger = "near_overflow"
                        last_tof = dist_mm
                        break
                    elif status == 0:
                        tof_err_streak = 0
                        last_tof = dist_mm
                        if dist_mm <= eff_stop:
                            tof_hits += 1
                            if tof_hits >= self.consecutive_hits:
                                self._stop_raw(brake=True)
                                reason = "ok"
                                stop_trigger = "stop_mm"
                                break
                        else:
                            tof_hits = 0
                    elif status in CLEAR_CODES:
                        tof_err_streak = 0
                        tof_hits = 0
                        last_tof = None
                    else:
                        tof_err_streak += 1
                        if tof_err_streak >= self.err_streak_limit + 10:
                            reason = "tof_read_error"
                            break

                goal_base = self._compute_straight_goal_pct(cruise, floor_pct, last_tof, eff_stop, eff_decel)
                if goal_base < ramp_pct:
                    ramp_pct = goal_base
                elif self.straight_ramp_pct_s > 0.0:
                    ramp_pct = _step_ramp_val(ramp_pct, goal_base, self.straight_ramp_pct_s * dt_s)
                else:
                    ramp_pct = goal_base

                self._step_heading_drive(ramp_pct, dt_s, yaw, gz, goal_yaw)
                tick += 1
                self._slp(int(loop_ms))
        finally:
            self._stop_raw(brake=True)

        if is_debug():
            log_action(
                "MazeCar:" + self.name,
                "drive_until_tof",
                "stop_mm=%d tof=%s st=%s trig=%s dt_ms=%d end=%s"
                % (eff_stop, last_tof, last_tof_status, stop_trigger, self._tdiff(self._tms(), t_start), reason),
            )
        return {
            "ok": reason == "ok",
            "aborted": reason == "aborted",
            "end_reason": reason,
            "stop_trigger": stop_trigger,
            "trigger_tof_mm": last_tof,
            "trigger_tof_status": last_tof_status,
            "goal_yaw_deg": round(goal_yaw, 2),
            "end_yaw_deg": round(last_yaw, 2),
        }

    def ensure_turn_clearance(
        self,
        tof,
        min_clear_mm=None,
        backoff_target_mm=None,
        backoff_pct=None,
        target_yaw=None,
        timeout_ms=None,
        stop_key=None,
        loop_ms=15,
    ):
        """
        转弯前防卡墙净空微退避让：
          若当前 TOF 前距 < min_clear_mm 或处于近距溢出码 (12, 14)，
          锁定当前航向缓慢倒退至连续 2 帧 >= backoff_target_mm（或 Clear 超量程码 7/15）后 11 短路抱闸。
        """
        self._require_groups(("tracks", "straight_comp", "heading_pid", "tof_stop", "imu"), "转弯前安全微退")
        self._validate_tof(tof, "转弯前安全微退")
        chk_stop = self._stop_checker(stop_key)

        eff_min = max(1, int(self.min_clear_mm if min_clear_mm is None else min_clear_mm))
        eff_target = max(eff_min, int(self.backoff_target_mm if backoff_target_mm is None else backoff_target_mm))
        goal_base = -abs(float(self.backoff_pct if backoff_pct is None else backoff_pct))
        t_lim = int(self.backoff_timeout_ms if timeout_ms is None else timeout_ms)

        pre_mm, pre_st = tof.read_sample(timeout_ms=80)
        need_backoff = (pre_st in NEAR_OVERFLOW_CODES) or (pre_st == 0 and pre_mm < eff_min)
        if not need_backoff:
            if is_debug():
                log_action(
                    "MazeCar:" + self.name,
                    "ensure_turn_clearance",
                    "backed_off=False pre_tof=%s st=%s dt_ms=0 end=ok" % (pre_mm, pre_st),
                )
            return {
                "ok": True,
                "backed_off": False,
                "pre_tof_mm": pre_mm,
                "pre_tof_status": pre_st,
                "end_tof_mm": pre_mm,
                "end_tof_status": pre_st,
                "end_reason": "ok",
            }

        self._heading_i_term = 0.0
        init_yaw, _ = self._read_imu()
        goal_yaw = init_yaw if target_yaw is None else float(target_yaw)
        eff_ramp = max(self.straight_ramp_pct_s, 180.0)
        ramp_pct = 0.0
        clear_hits = 0
        err_streak = 0
        last_mm = 0 if pre_st in NEAR_OVERFLOW_CODES else int(pre_mm)
        last_st = pre_st
        reason = "backoff_timeout"

        t_start = self._tms()
        t_prev = t_start
        try:
            while True:
                now = self._tms()
                if self._tdiff(now, t_start) >= t_lim:
                    reason = "backoff_timeout"
                    break
                if chk_stop():
                    reason = "aborted"
                    break

                dt_ms = self._tdiff(now, t_prev)
                if dt_ms <= 0:
                    dt_ms = int(loop_ms)
                t_prev = now
                dt_s = min(dt_ms, 100) / 1000.0

                yaw, gz = self._read_imu()
                d_mm, st = tof.read_sample(timeout_ms=80)
                last_st = st
                if d_mm < 0 or st in FATAL_CODES:
                    err_streak += 1
                    if err_streak >= self.err_streak_limit:
                        reason = "tof_read_error"
                        break
                elif st in NEAR_OVERFLOW_CODES:
                    err_streak = 0
                    clear_hits = 0
                    last_mm = 0
                elif (st == 0 and d_mm >= eff_target) or (st in CLEAR_CODES):
                    err_streak = 0
                    last_mm = d_mm if st == 0 else eff_target
                    clear_hits += 1
                    if clear_hits >= 2:
                        self._stop_raw(brake=True)
                        reason = "ok"
                        break
                elif st == 0:
                    err_streak = 0
                    clear_hits = 0
                    last_mm = d_mm
                else:
                    err_streak += 1
                    if err_streak >= self.err_streak_limit + 10:
                        reason = "tof_read_error"
                        break

                ramp_pct = _step_ramp_val(ramp_pct, goal_base, eff_ramp * dt_s)
                self._step_heading_drive(ramp_pct, dt_s, yaw, gz, goal_yaw)
                self._slp(int(loop_ms))
        finally:
            self._stop_raw(brake=True)

        if is_debug():
            log_action(
                "MazeCar:" + self.name,
                "ensure_turn_clearance",
                "backed_off=True pre=%s end_tof=%s st=%s dt_ms=%d end=%s"
                % (pre_mm, last_mm, last_st, self._tdiff(self._tms(), t_start), reason),
            )
        return {
            "ok": reason == "ok",
            "backed_off": True,
            "aborted": reason == "aborted",
            "pre_tof_mm": pre_mm,
            "pre_tof_status": pre_st,
            "end_tof_mm": last_mm,
            "end_tof_status": last_st,
            "end_reason": reason,
        }

    # ------------------------------------------------------------------
    # 自动死区扫频标定
    # ------------------------------------------------------------------
    def scan_deadzone(
        self,
        mode="straight",
        direction=None,
        start_pct=20.0,
        step_pct=5.0,
        max_pct=70.0,
        hold_ms=700,
        pause_ms=300,
        side="both",
        scale_l=1.0,
        scale_r=1.0,
        tof=None,
        stop_key=None,
        save_path=None,
        apply_config=False,
        loop_ms=10,
    ):
        """阶跃扫频自动检测履带静摩擦起动百分比（仅传入 save_path 时才显式写盘）。"""
        self._require_groups(("tracks", "imu"), "自动死区扫频")
        m = str(mode or "straight").lower().strip()
        if m not in ("straight", "turn"):
            raise ValueError("[MazeCar:%s] scan_deadzone 仅支持 'straight' 或 'turn'" % self.name)
        if tof is not None:
            self._validate_tof(tof, "扫频辅助 TOF")
        chk_stop = self._stop_checker(stop_key)

        if direction is None:
            direction = "fwd" if m == "straight" else "left"
        dir_s = str(direction).lower().strip()
        sign = -1.0 if dir_s in ("bwd", "backward", "right", "cw") else 1.0

        steps = []
        detected_min = None
        aborted = False
        pct = float(start_pct)
        t_scan0 = self._tms()

        try:
            while pct <= float(max_pct) + 1e-6:
                if m == "straight":
                    raw_l = sign * pct if side in ("both", "left", "L") else 0.0
                    raw_r = sign * pct if side in ("both", "right", "R") else 0.0
                else:
                    raw_l = -sign * pct if side in ("both", "left", "L") else 0.0
                    raw_r = sign * pct if side in ("both", "right", "R") else 0.0

                out_l = clamp(raw_l * float(scale_l), -100.0, 100.0)
                out_r = clamp(raw_r * float(scale_r), -100.0, 100.0)
                yaw0, _ = self._read_imu()
                tof0 = tof.read_mm(ignore_error=True) if tof is not None else None
                if tof0 is not None and tof0 < 0:
                    tof0 = None

                peak_gz = 0.0
                last_yaw = yaw0
                t0 = self._tms()
                while self._tdiff(self._tms(), t0) < int(hold_ms):
                    if chk_stop():
                        aborted = True
                        break
                    self._open_drive_raw(out_l, out_r)
                    yaw, gz = self._read_imu()
                    last_yaw = yaw
                    if abs(gz) > peak_gz:
                        peak_gz = abs(gz)
                    self._slp(int(loop_ms))

                self._stop_raw(brake=True)
                tof1 = tof.read_mm(ignore_error=True) if tof is not None else None
                if tof1 is not None and tof1 < 0:
                    tof1 = None
                d_yaw = last_yaw - yaw0
                d_tof = (tof1 - tof0) if (tof0 is not None and tof1 is not None) else None

                if m == "turn":
                    moved = (peak_gz >= 8.0 and abs(d_yaw) >= 1.5)
                else:
                    moved = (abs(d_tof) >= 8) if d_tof is not None else (peak_gz >= 12.0)

                if detected_min is None and moved:
                    detected_min = round(pct, 1)

                steps.append({
                    "pct": round(pct, 1),
                    "l_pct": round(out_l, 1),
                    "r_pct": round(out_r, 1),
                    "peak_abs_gz": round(peak_gz, 2),
                    "delta_yaw_deg": round(d_yaw, 2),
                    "delta_tof_mm": d_tof,
                    "moved": bool(moved),
                })
                if aborted:
                    break
                if int(pause_ms) > 0:
                    tp = self._tms()
                    while self._tdiff(self._tms(), tp) < int(pause_ms):
                        if chk_stop():
                            aborted = True
                            break
                        self._slp(int(loop_ms))
                if aborted:
                    break
                pct += float(step_pct)
        finally:
            self._stop_raw(brake=True)

        if apply_config and detected_min is not None:
            if m == "turn":
                self.set_turn_comp(
                    min_turn_l=detected_min, min_turn_r=detected_min,
                    scale_turn_l=scale_l, scale_turn_r=scale_r,
                )
            else:
                self.set_straight_comp(
                    min_straight_l=detected_min, min_straight_r=detected_min,
                    scale_straight_l=scale_l, scale_straight_r=scale_r,
                )
        if save_path is not None:
            self.save_calib(save_path)

        if is_debug():
            log_action(
                "MazeCar:" + self.name,
                "scan_deadzone",
                "mode=%s min_pct=%s steps=%d dt_ms=%d end=%s"
                % (m, detected_min, len(steps), self._tdiff(self._tms(), t_scan0), "aborted" if aborted else "ok"),
            )
        return {
            "ok": not aborted,
            "aborted": aborted,
            "mode": m,
            "detected_min_pct": detected_min,
            "steps": steps,
        }

    def deinit(self):
        for ch in self._tracks.values():
            try:
                ch.deinit()
            except Exception:
                pass
        self._tracks.clear()
        self._track_meta.clear()
        self._configured_groups.discard("tracks")
        self._imu = None
        self._configured_groups.discard("imu")
