# -*- coding: utf-8 -*-
"""MicroPython Raw REPL 客户端（基于官方 pyboard 协议），用于绕过 mpremote cp 失败场景。"""
from __future__ import annotations

import base64
import subprocess
import sys
import time

try:
    import serial
except ImportError:
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "pyserial", "--quiet"])
        import serial
    except Exception as e:
        raise SystemExit(f"需要 pyserial，请运行: pip install pyserial ({e})") from e


class PyboardError(Exception):
    pass


class Pyboard:
    def __init__(self, device, baudrate=115200):
        self.device = device
        self.baudrate = baudrate
        self.serial = None

    def open(self, *, soft_reset_on_enter=False):
        try:
            self.serial = serial.Serial(
                self.device,
                baudrate=self.baudrate,
                interCharTimeout=1,
                timeout=2.0,
            )
        except Exception as e:
            raise PyboardError(
                f"无法打开串口 {self.device}: {e}\n"
                "请关闭 Thonny、串口监视器或其它占用 COM 口的程序后重试。"
            ) from e
        self.enter_raw_repl(soft_reset_on_enter=soft_reset_on_enter)

    def _dtr_reset(self):
        """硬件 DTR 复位（避免 Raw REPL 里 machine.reset 在固件已跑 main 时卡死）。"""
        self.serial.setDTR(False)
        time.sleep(0.05)
        self.serial.setDTR(True)
        time.sleep(0.05)
        self.serial.setDTR(False)
        time.sleep(0.35)

    def close(self, *, hard_reset=False):
        if self.serial and self.serial.is_open:
            try:
                if hard_reset:
                    try:
                        self._dtr_reset()
                    except Exception:
                        try:
                            self.exec_("import machine\nmachine.reset()\n", timeout=3.0)
                            time.sleep(0.3)
                        except Exception:
                            pass
                else:
                    self.exit_raw_repl(soft_reset=True)
            except Exception:
                pass
            self.serial.close()

    def read_until(self, min_num_bytes, ending, timeout=10.0):
        data = self.serial.read(min_num_bytes)
        timeout_count = 0
        while True:
            if data.endswith(ending):
                break
            if self.serial.in_waiting > 0:
                data = data + self.serial.read(1)
                timeout_count = 0
            else:
                timeout_count += 1
                if timeout is not None and timeout_count >= int(100 * timeout):
                    break
                time.sleep(0.01)
        return data

    def enter_raw_repl(self, soft_reset_on_enter=False):
        """进入 Raw REPL。上传时不要 soft_reset_on_enter，否则会先跑一遍旧 main.py。"""
        self.serial.write(b"\r\x03\x03")
        time.sleep(0.15)
        n = self.serial.in_waiting
        while n > 0:
            self.serial.read(n)
            n = self.serial.in_waiting

        banner_end = b"raw REPL; CTRL-B to exit\r\n"
        for _ in range(8):
            self.serial.write(b"\r\x01")
            data = self.read_until(1, banner_end, timeout=2.5)
            if data.endswith(banner_end):
                break
            self.serial.write(b"\r\x03\x03")
            time.sleep(0.12)
        else:
            raise PyboardError("未能进入 MicroPython Raw REPL，请检查固件与串口。")

        if soft_reset_on_enter:
            self.serial.write(b"\x04")
            self.read_until(1, b"soft reboot\r\n", timeout=3.0)
            time.sleep(0.85)
            self.serial.write(b"\x03\x03")
            time.sleep(0.2)
            data = self.read_until(1, banner_end, timeout=3.0)
            if not data.endswith(banner_end):
                raise PyboardError("软复位后未进入 Raw REPL。")
        # 不读走末尾 '>'，留给 exec_raw_no_follow

    def _wait_raw_repl_prompt(self, timeout=8.0):
        """Raw REPL 每条命令前应有 '>'；若缓冲里已有则直接返回。"""
        deadline = time.time() + timeout
        stash = b""
        while time.time() < deadline:
            if stash.endswith(b">"):
                return
            if self.serial.in_waiting > 0:
                stash += self.serial.read(1)
                continue
            time.sleep(0.02)
        raise PyboardError("等待 REPL 提示符超时")

    def exit_raw_repl(self, soft_reset=True):
        if soft_reset:
            self.serial.write(b"\x04")
            time.sleep(0.2)
        self.serial.write(b"\r\x02")
        time.sleep(0.1)

    def exec_raw_no_follow(self, command):
        command_bytes = command.encode("utf-8") if isinstance(command, str) else command
        self._wait_raw_repl_prompt(timeout=8.0)
        for i in range(0, len(command_bytes), 256):
            self.serial.write(command_bytes[i : min(i + 256, len(command_bytes))])
            time.sleep(0.005)
        self.serial.write(b"\x04")
        data = self.serial.read(2)
        if data != b"OK":
            raise PyboardError("Raw REPL 未返回 OK: " + repr(data))

    def follow(self, timeout=10.0):
        data = self.read_until(1, b"\x04", timeout=timeout)
        if not data.endswith(b"\x04"):
            raise PyboardError("等待 stdout 超时")
        stdout = data[:-1]
        data_err = self.read_until(1, b"\x04", timeout=timeout)
        if not data_err.endswith(b"\x04"):
            raise PyboardError("等待 stderr 超时")
        stderr = data_err[:-1]
        return stdout, stderr

    def exec_(self, command, timeout=15.0):
        self.exec_raw_no_follow(command)
        stdout, stderr = self.follow(timeout=timeout)
        if stderr:
            err_msg = stderr.decode("utf-8", errors="replace").strip()
            raise PyboardError(f"MicroPython 执行错误:\n{err_msg}")
        return stdout.decode("utf-8", errors="replace")


def purge_main_artifacts(pyb, remote_path):
    """删掉旧 main、临时文件、.mpy，避免板子跑缓存字节码或其它副本。"""
    tmp = remote_path + ".__bf_upload"
    lines = [
        "import os, gc",
        "gc.collect()",
        f"targets = [{remote_path!r}, {tmp!r}, 'main.mpy']",
        "for t in targets:",
        "    try:",
        "        os.remove(t)",
        "    except OSError:",
        "        pass",
        "try:",
        "    for n in os.listdir('lib'):",
        "        pass",
        "except OSError:",
        "    pass",
        "try:",
        "    import os as _o",
        "    if '__pycache__' in _o.listdir():",
        "        for n in _o.listdir('__pycache__'):",
        "            if n.startswith('main.'):",
        "                try:",
        "                    _o.remove('__pycache__/' + n)",
        "                except OSError:",
        "                    pass",
        "except OSError:",
        "    pass",
        "print('PURGE_OK')",
    ]
    out = pyb.exec_("\n".join(lines), timeout=10.0)
    if "PURGE_OK" not in out:
        raise PyboardError("清理板载 main 副本失败: " + out)


def write_remote_file(pyb, remote_path, data_bytes, on_progress=None):
    """单次 Raw REPL 脚本写入：直接 wb 截断 main.py，避免 remove/rename 的 ENOENT。"""
    _ensure_remote_parent_dir(pyb, remote_path)
    purge_main_artifacts(pyb, remote_path)
    chunk_size = 1800
    b64_parts = [
        base64.b64encode(data_bytes[i : i + chunk_size]).decode("ascii")
        for i in range(0, len(data_bytes), chunk_size)
    ]
    lines = [
        "import ubinascii, os",
        f"f = open({remote_path!r}, 'wb')",
    ]
    for idx, b64 in enumerate(b64_parts):
        lines.append(f"f.write(ubinascii.a2b_base64({b64!r}))")
        if on_progress:
            done = min((idx + 1) * chunk_size, len(data_bytes))
            on_progress(done, len(data_bytes))
    lines += [
        "f.close()",
        "try:",
        "    import esp",
        "    esp.sync()",
        "except Exception:",
        "    pass",
        "print('WRITE_OK')",
    ]
    out = pyb.exec_("\n".join(lines), timeout=max(20.0, len(data_bytes) / 200.0))
    if "WRITE_OK" not in out:
        raise PyboardError("写入脚本未返回 WRITE_OK: " + out)


def verify_remote_exact(pyb, remote_path, data_bytes):
    """读回板载文件 SHA256，与本地一致才算上传成功。"""
    import hashlib

    want = hashlib.sha256(data_bytes).hexdigest()
    script = f"""
import uhashlib, ubinascii
with open({remote_path!r}, 'rb') as f:
    body = f.read()
print('VERIFY_LEN', len(body))
print('VERIFY_SHA256', ubinascii.hexlify(uhashlib.sha256(body).digest()).decode())
"""
    out = pyb.exec_(script.strip(), timeout=20.0)
    sha_line = [ln for ln in out.splitlines() if ln.startswith("VERIFY_SHA256")]
    if not sha_line:
        raise PyboardError("读回校验失败（无 SHA256）:\n" + out)
    got = sha_line[0].split()[-1].strip().lower()
    if got != want.lower():
        raise PyboardError(f"SHA256 不一致\n  本地 {want}\n  板端 {got}\n{out}")
    print(f"[verify] SHA256 一致 ({want[:16]}…)", flush=True)
    return out


def is_oserror_84(err_text):
    return "OSError: 84" in (err_text or "") or "OSError(84" in (err_text or "")


def board_vfs_diagnose(pyb):
    from vfs_board import BOARD_DIAG

    return pyb.exec_(BOARD_DIAG.strip(), timeout=12.0)


def board_vfs_repair(pyb):
    from vfs_board import BOARD_REPAIR

    return pyb.exec_(BOARD_REPAIR.strip(), timeout=45.0)


def _open_serial_no_reset(device: str, baudrate: int = 115200):
    """打开串口且尽量不触发 ESP32 CDC 的 DTR 复位（否则会重新跑 main.py）。"""
    ser = serial.Serial()
    ser.port = device
    ser.baudrate = baudrate
    ser.timeout = 2.0
    ser.write_timeout = 2.0
    ser.dtr = False
    ser.rts = False
    ser.open()
    return ser


def _drain_serial(ser, limit=8192):
    parts = []
    total = 0
    while ser.in_waiting > 0 and total < limit:
        chunk = ser.read(min(ser.in_waiting, 512))
        if not chunk:
            break
        parts.append(chunk)
        total += len(chunk)
    return b"".join(parts).decode("utf-8", errors="replace")


def interrupt_running_program(device: str, *, hard_reset: bool = False) -> str:
    """打断板上正在跑的 Python（等同 Thonny 停止）：Ctrl+C → Raw REPL → 退回 REPL，不复位。"""
    pyb = Pyboard(device)
    pyb.serial = _open_serial_no_reset(device)
    ser = pyb.serial
    lines: list[str] = []
    blob = ""
    try:
        time.sleep(0.08)
        blob += _drain_serial(ser)

        for i in range(48):
            ser.write(b"\x03")
            time.sleep(0.04)
            if i % 5 == 4:
                ser.write(b"\r\x03\x03")
                time.sleep(0.06)
            blob += _drain_serial(ser)
            if "KeyboardInterrupt" in blob or ">>>" in blob:
                lines.append("[stop] 已收到键盘中断 / REPL 提示")
                break

        interrupted = "KeyboardInterrupt" in blob or ">>>" in blob
        raw_ok = False
        try:
            pyb.enter_raw_repl(soft_reset_on_enter=False)
            raw_ok = True
            interrupted = True
            lines.append("[stop] 已进入 Raw REPL（用户程序已中断）")
            pyb.exit_raw_repl(soft_reset=False)
            time.sleep(0.12)
            ser.write(b"\r\x03")
            time.sleep(0.12)
            blob += _drain_serial(ser)
        except PyboardError as e:
            if not interrupted:
                lines.append(f"[stop] 未能进入 Raw REPL: {e}")
                for _ in range(16):
                    ser.write(b"\r\x03\x03")
                    time.sleep(0.07)
                time.sleep(0.2)
                ser.write(b"\r\x02")
                blob += _drain_serial(ser)
            else:
                lines.append(f"[stop] Raw REPL 收尾失败（Ctrl+C 可能已生效）: {e}")

        if hard_reset:
            pyb._dtr_reset()
            lines.append("[stop] 已 DTR 硬复位")
            blob += _drain_serial(ser)

        if blob.strip():
            lines.append(blob.rstrip())

        if interrupted or raw_ok or ">>>" in blob:
            lines.append("STOP_OK")
        else:
            lines.append(
                "[stop] 未在串口确认程序已停下；可右键「停止」尝试硬复位，或关闭 Thonny 等占口程序后重试"
            )
            lines.append("STOP_FAIL")
        return "\n".join(lines) + "\n"
    finally:
        try:
            if pyb.serial and pyb.serial.is_open:
                pyb.serial.close()
        except Exception:
            pass


def _ensure_remote_parent_dir(pyb, remote_path):
    if "/" not in remote_path:
        return
    parts = [p for p in remote_path.split("/")[:-1] if p]
    if not parts:
        return
    lines = ["import os", "cur = ''"]
    for part in parts:
        lines.append(f"cur = (cur + '/' + {part!r}) if cur else {part!r}")
        lines.append("try:\n    os.mkdir(cur)\nexcept OSError:\n    pass")
    pyb.exec_("\n".join(lines), timeout=3.0)