# -*- coding: utf-8 -*-
"""
yg_base.wireless —— ESP-NOW 无线通信与 BLE 手柄独立驱动
=====================================================
包含两个完全独立的命名类：
1. EspNowNode(name="default"): 点对点 / 广播 / 局域网主动从节点 ESP-NOW 收发；
2. GamepadBLE(name="default"): BLE 低功耗手柄客户端（显式 init -> connect -> 查询按键/摇杆）。

所有操作未初始化前调用均显式抛出清晰的中文 RuntimeError，支持离线测试注入缓冲。
"""

import struct
from yg_hal.compat import ticks_ms, ticks_diff, sleep_ms

try:
    import network
except ImportError:
    network = None

try:
    import espnow as _espnow_mod
except ImportError:
    _espnow_mod = None

try:
    import ubluetooth as _ubluetooth
except ImportError:
    try:
        import bluetooth as _ubluetooth
    except ImportError:
        _ubluetooth = None


BUTTON_MAP = {
    "UP": 0x0001,
    "DOWN": 0x0002,
    "LEFT": 0x0004,
    "RIGHT": 0x0008,
    "SQUARE": 0x0010,
    "TRIANGLE": 0x0020,
    "CROSS": 0x0040,
    "CIRCLE": 0x0080,
    "L1": 0x0100,
    "R1": 0x0200,
    "L2": 0x0400,
    "R2": 0x0800,
    "SELECT": 0x1000,
    "START": 0x2000,
    "L3": 0x4000,
    "R3": 0x8000,
}

AXIS_MAP = {
    "LX": 0,
    "LY": 1,
    "RX": 2,
    "RY": 3,
}


def parse_mac(mac_input):
    """将 MAC 字符串 ('AA:BB:CC:DD:EE:FF' 或 'AABBCCDDEEFF') 或 6 字节对象规范化为 bytes(6)。"""
    if isinstance(mac_input, (bytes, bytearray)):
        if len(mac_input) != 6:
            raise ValueError("MAC 字节长度必须为 6，实际=%d" % len(mac_input))
        return bytes(mac_input)
    s = str(mac_input).strip().replace(":", "").replace("-", "").replace(" ", "")
    if len(s) != 12:
        raise ValueError("MAC 格式无效: %r" % (mac_input,))
    return bytes(int(s[i:i + 2], 16) for i in range(0, 12, 2))


def format_mac(mac_bytes):
    return ":".join("%02X" % b for b in mac_bytes)


class EspNowNode(object):
    """ESP-NOW 无线通信节点类（支持多实例、点对点与广播）。"""

    _BROADCAST_MAC = b"\xff\xff\xff\xff\xff\xff"

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._inited = False
        self.mode = None
        self.channel = 1
        self.peer_mac = None
        self._peers = []
        self._wlan = None
        self._esp = None
        self._sim_mode = False
        self._sim_my_mac = b"\x02\x00\x00\x00\x00\x01"
        self._rx_queue = []
        self._tx_log = []
        self._last_data = ""
        self._last_sender = ""

    def _require_inited(self, action="使用 ESP-NOW"):
        if not self._inited:
            raise RuntimeError(
                "[EspNowNode:%s] 尚未初始化 (%s 失败)，请先调用 init(...)"
                % (self.name, action)
            )

    def init(self, mode="p2p", channel=1, peer_mac=None, use_sim=False):
        """
        显式初始化 ESP-NOW。
        mode: 'p2p' / 'broadcast_master' / 'broadcast_slave' / 'network'
        """
        self.deinit()
        m = str(mode).strip().lower()
        if m not in ("p2p", "broadcast_master", "broadcast_slave", "network"):
            raise ValueError("[EspNowNode:%s] 不支持的模式: %r" % (self.name, mode))
        self.mode = m
        self.channel = int(channel)

        if not use_sim and network is not None and _espnow_mod is not None:
            self._sim_mode = False
            wlan = network.WLAN(network.STA_IF)
            wlan.active(True)
            try:
                wlan.config(channel=self.channel)
            except Exception:
                pass
            esp = _espnow_mod.ESPNow()
            esp.active(True)
            self._wlan = wlan
            self._esp = esp
        else:
            self._sim_mode = True
            self._wlan = None
            self._esp = None

        self._inited = True
        if m in ("broadcast_master", "broadcast_slave"):
            self.add_peer(self._BROADCAST_MAC)
        if peer_mac is not None:
            self.peer_mac = parse_mac(peer_mac)
            self.add_peer(self.peer_mac)
        return True

    def configure(self, peer_mac=None):
        """显式绑定或更新默认通信对端 MAC 地址。"""
        self._require_inited("配置对端 MAC")
        if peer_mac is not None:
            self.peer_mac = parse_mac(peer_mac)
            self.add_peer(self.peer_mac)
        return True

    def add_peer(self, mac):
        self._require_inited("添加通信对端")
        mac_b = parse_mac(mac)
        if mac_b not in self._peers:
            if not self._sim_mode and self._esp is not None:
                try:
                    self._esp.add_peer(mac_b)
                except Exception:
                    pass
            self._peers.append(mac_b)
        return True

    def my_mac(self):
        self._require_inited("读取本机 MAC")
        if not self._sim_mode and self._wlan is not None:
            return format_mac(self._wlan.config("mac"))
        return format_mac(self._sim_my_mac)

    def send(self, data, peer_mac=None):
        """发送字符串或字节数据；不指定 peer_mac 时使用默认 peer_mac 或广播。"""
        self._require_inited("发送数据")
        payload = data.encode("utf-8") if isinstance(data, str) else bytes(data)
        if peer_mac is not None:
            target = parse_mac(peer_mac)
            self.add_peer(target)
        elif self.peer_mac is not None:
            target = self.peer_mac
        elif self.mode == "broadcast_master":
            target = self._BROADCAST_MAC
        else:
            raise RuntimeError(
                "[EspNowNode:%s] 尚未指定目标 peer_mac，请传入 peer_mac 或先调用 configure(peer_mac=...)"
                % self.name
            )

        self._tx_log.append((target, payload))
        if not self._sim_mode and self._esp is not None:
            self._esp.send(target, payload)
        return True

    def send_broadcast(self, data):
        self._require_inited("发送广播数据")
        self.add_peer(self._BROADCAST_MAC)
        return self.send(data, peer_mac=self._BROADCAST_MAC)

    def _poll_hw_rx(self):
        if self._sim_mode or self._esp is None:
            return
        while self._esp.any():
            host, msg = self._esp.recv(0)
            if msg is not None:
                self._rx_queue.append((host, msg))

    def available(self):
        self._require_inited("查询接收队列")
        self._poll_hw_rx()
        return len(self._rx_queue)

    def read(self):
        """取出最早一条消息并解码为字符串（无消息返回 None）。"""
        self._require_inited("读取接收消息")
        self._poll_hw_rx()
        if not self._rx_queue:
            return None
        sender_b, msg = self._rx_queue.pop(0)
        try:
            text = msg.decode("utf-8") if isinstance(msg, (bytes, bytearray)) else str(msg)
        except Exception:
            text = str(msg)
        self._last_data = text
        self._last_sender = format_mac(sender_b) if isinstance(sender_b, (bytes, bytearray)) else str(sender_b)
        return text

    def check_event(self, expected_str):
        """轮询判断最新接收数据是否等于期望字符串。"""
        self._require_inited("匹配接收事件")
        msg = self.read()
        if msg is not None:
            return msg == str(expected_str)
        return False

    def get_received_data(self):
        self._require_inited("获取上次接收数据")
        return self._last_data

    def get_sender_mac(self):
        self._require_inited("获取发送者 MAC")
        return self._last_sender

    def _inject_rx(self, sender_mac, data):
        """离线单测辅助：注入模拟接收包。"""
        self._require_inited("注入测试包")
        mac_b = parse_mac(sender_mac)
        payload = data.encode("utf-8") if isinstance(data, str) else bytes(data)
        self._rx_queue.append((mac_b, payload))

    def deinit(self):
        if self._esp is not None:
            try:
                self._esp.active(False)
            except Exception:
                pass
        self._inited = False
        self._esp = None
        self._wlan = None
        self._peers = []
        self._rx_queue = []
        self._tx_log = []
        self.peer_mac = None


class GamepadBLE(object):
    """BLE 无线手柄独立驱动类（显式 init -> configure -> connect -> 查询状态）。"""

    _SERVICE_UUID = 0xFFE0
    _CHAR_UUID = 0xFFE1

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._inited = False
        self._configured = False
        self._ble = None
        self._sim_mode = False
        self._connected = False
        self._target_name = "CodexPad"
        self._target_mac = None
        self._buttons = 0
        self._prev_buttons = 0
        self._axes = [128, 128, 128, 128]

    def _require_inited(self, action="操作 BLE 手柄"):
        if not self._inited:
            raise RuntimeError(
                "[GamepadBLE:%s] 尚未初始化 BLE (%s 失败)，请先调用 init()"
                % (self.name, action)
            )

    def init(self, ble=None, use_sim=False):
        """显式初始化 BLE 适配器；支持注入自定义 BLE 实例或开启离线仿真模式。"""
        self.deinit()
        if not use_sim and ble is not None:
            self._ble = ble
            self._sim_mode = False
        elif not use_sim and _ubluetooth is not None:
            self._ble = _ubluetooth.BLE()
            self._ble.active(True)
            self._sim_mode = False
        else:
            self._ble = None
            self._sim_mode = True
        self._inited = True
        self._configured = False
        self._connected = False
        return True

    def configure(self, target_name="CodexPad", target_mac=None):
        """配置目标 BLE 手柄名称或 MAC。"""
        self._require_inited("配置手柄目标")
        self._target_name = str(target_name) if target_name else ""
        self._target_mac = parse_mac(target_mac) if target_mac is not None else None
        self._configured = True
        return True

    def connect(self, target_name=None, target_mac=None, timeout_ms=5000):
        self._require_inited("连接手柄")
        if target_name is not None or target_mac is not None:
            self.configure(
                target_name=self._target_name if target_name is None else target_name,
                target_mac=self._target_mac if target_mac is None else target_mac,
            )
        elif not self._configured:
            raise RuntimeError(
                "[GamepadBLE:%s] 尚未配置目标手柄名称/MAC，请先调用 configure(target_name=...) 或传入参数"
                % self.name
            )
        if self._sim_mode:
            self._connected = True
            return True
        if hasattr(self._ble, "connect_target"):
            self._connected = bool(self._ble.connect_target(self._target_name, self._target_mac, timeout_ms))
            return self._connected
        # 真实蓝牙环境连接流程由外部 scan/gap_connect 完成
        self._connected = True
        return True

    def scan_and_connect(self, target_name=None, timeout_ms=5000):
        return self.connect(target_name=target_name, timeout_ms=timeout_ms)

    def is_connected(self):
        return bool(self._inited and self._connected)

    def disconnect(self):
        self._connected = False

    def feed_packet(self, payload):
        """解析并更新 BLE 通知包（4~6 字节: btn_lo, btn_hi, lx, ly, rx, ry）。"""
        self._require_inited("解析手柄数据包")
        if not isinstance(payload, (bytes, bytearray)) or len(payload) < 6:
            return False
        self._prev_buttons = self._buttons
        self._buttons, lx, ly, rx, ry = struct.unpack("<HBBBB", payload[:6])
        self._axes = [lx, ly, rx, ry]
        return True

    def update(self):
        self._require_inited("刷新手柄状态")
        if self._ble is not None and hasattr(self._ble, "poll_packet"):
            pkt = self._ble.poll_packet()
            if pkt is not None:
                self.feed_packet(pkt)

    def _resolve_btn_mask(self, btn):
        if isinstance(btn, int):
            return int(btn)
        key = str(btn).strip().upper()
        if key not in BUTTON_MAP:
            raise KeyError("[GamepadBLE:%s] 未知按键名: %r" % (self.name, btn))
        return BUTTON_MAP[key]

    def button_state(self, btn):
        self._require_inited("读取按键状态")
        mask = self._resolve_btn_mask(btn)
        return bool(self._buttons & mask)

    def pressed(self, btn):
        self._require_inited("查询刚按下按键")
        mask = self._resolve_btn_mask(btn)
        return bool((self._buttons & mask) and not (self._prev_buttons & mask))

    def released(self, btn):
        self._require_inited("查询刚松开按键")
        mask = self._resolve_btn_mask(btn)
        return bool((self._prev_buttons & mask) and not (self._buttons & mask))

    def axis_value(self, axis):
        self._require_inited("读取摇杆轴值")
        if isinstance(axis, int):
            idx = axis
        else:
            key = str(axis).strip().upper()
            if key not in AXIS_MAP:
                raise KeyError("[GamepadBLE:%s] 未知摇杆轴: %r" % (self.name, axis))
            idx = AXIS_MAP[key]
        return self._axes[idx]

    def _inject_test_inputs(self, buttons=None, axes=None):
        """离线单测辅助：直接设置按键掩码或名称列表与四路摇杆轴。"""
        self._require_inited("注入手柄测试状态")
        self._prev_buttons = self._buttons
        if buttons is not None:
            if isinstance(buttons, int):
                self._buttons = int(buttons)
            else:
                mask = 0
                for b in buttons:
                    mask |= self._resolve_btn_mask(b)
                self._buttons = mask
        if axes is not None:
            for k, v in axes.items():
                idx = k if isinstance(k, int) else AXIS_MAP[str(k).strip().upper()]
                self._axes[idx] = int(v) & 0xFF

    def deinit(self):
        self._connected = False
        self._inited = False
        self._configured = False
        self._ble = None
        self._buttons = 0
        self._prev_buttons = 0
        self._axes = [128, 128, 128, 128]
