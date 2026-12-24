#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ESP32-S3 一键烧录 firmware（内置加密 SDK）；按芯片 Flash 容量自动选 bin。
"""
import json
import sys
import os
import time
import subprocess

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
FIRMWARE_ROOT = os.path.dirname(SCRIPT_DIR)
FIRMWARE_DIR = FIRMWARE_ROOT
SDK_VERSION_PATH = os.path.join(FIRMWARE_DIR, "SDK_VERSION.json")

# 默认文件名（可被 SDK_VERSION.json 的 firmwareByFlashMb 覆盖）
DEFAULT_FIRMWARE_MAP = {
    8: (
        "firmware_8.bin",
        "firmware_sc_8.bin",
        "firmware_sc_8m.bin",
        "firmware_sc_N8R8.bin",
        "firmware_N8R8.bin",
    ),
    16: (
        "firmware_16.bin",
        "firmware_sc.bin",
        "firmware_sc_16.bin",
        "firmware_N8R16.bin",
    ),
    4: ("firmware_8.bin", "firmware_sc_8.bin", "firmware_sc.bin"),
}

SERIAL_OK = True
try:
    import serial
    import serial.tools.list_ports
except Exception:
    SERIAL_OK = False
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "pyserial", "--quiet"])
        import serial
        import serial.tools.list_ports
        SERIAL_OK = True
    except Exception:
        pass

try:
    import esptool  # noqa: F401
except ImportError:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "esptool", "--quiet"])


def find_esp_port():
    if not SERIAL_OK:
        return None
    ports = list(serial.tools.list_ports.comports())
    for p in ports:
        desc = (p.description or "").lower()
        hwid = (p.hwid or "").lower()
        dev = p.device.lower()
        if any(k in desc or k in hwid or k in dev for k in [
            "ch340", "wch", "cp210", "slab", "usb-serial", "usb serial", "esp"
        ]):
            return p.device
    valid = [
        p.device for p in ports
        if not any(x in p.device.lower() for x in ["bluetooth", "debug-console", "wlan"])
    ]
    if len(valid) == 1:
        return valid[0]
    return None


def _load_firmware_map():
    """flash MB -> 候选文件名列表（按优先级）。"""
    out = {k: list(v) for k, v in DEFAULT_FIRMWARE_MAP.items()}
    try:
        if os.path.isfile(SDK_VERSION_PATH):
            data = json.load(open(SDK_VERSION_PATH, encoding="utf-8"))
            by_mb = data.get("firmwareByFlashMb") or {}
            for key, val in by_mb.items():
                mb = int(key)
                if isinstance(val, str):
                    out[mb] = [val]
                elif isinstance(val, list):
                    out[mb] = val
    except Exception:
        pass
    return out


def resolve_firmware(flash_mb=None, force_name=None):
    """
    根据 Flash 容量（MB）选择 firmware/ 根目录下的 bin。
    force_name: 仅文件名，如 firmware_sc_8.bin（高级覆盖）
    """
    if force_name:
        p = os.path.join(FIRMWARE_DIR, force_name)
        if os.path.isfile(p):
            return p
        raise FileNotFoundError("未找到指定固件: " + p)

    fw_map = _load_firmware_map()
    if flash_mb in fw_map:
        candidates = fw_map[flash_mb]
    elif flash_mb is not None and flash_mb < 8:
        candidates = fw_map.get(4, []) + fw_map.get(8, [])
    else:
        # 未知容量：优先 16M 包，再 8M
        candidates = fw_map.get(16, []) + fw_map.get(8, [])

    seen = set()
    for name in candidates:
        if name in seen:
            continue
        seen.add(name)
        p = os.path.join(FIRMWARE_DIR, name)
        if os.path.isfile(p):
            return p

    for name in ("firmware_16.bin", "firmware_sc.bin", "firmware_8.bin", "firmware_sc_8.bin"):
        p = os.path.join(FIRMWARE_DIR, name)
        if os.path.isfile(p):
            return p
    raise FileNotFoundError(
        "未找到可用固件。请在 firmware/ 根目录放置 "
        "firmware_16.bin（16MB）与/或 firmware_8.bin（8MB）。"
    )


def _firmware_layout_mb_hint(basename):
    """从文件名推断分区布局（8 或 16），用于与 esptool 探测交叉校验。"""
    b = (basename or "").lower()
    if any(x in b for x in ("firmware_8", "firmware_sc_8", "n8r8", "_8m")):
        return 8
    if any(x in b for x in ("firmware_16", "firmware_sc_16", "n8r16", "n16r16")):
        return 16
    if b == "firmware_sc.bin":
        return 16
    return None


def erase_flash_chip(port):
    print("\n>>> 全盘擦除 Flash（修复损坏的 LittleFS 分区）…")
    cmd = [
        sys.executable, "-m", "esptool",
        "--chip", "esp32s3",
        "--port", port,
        "erase_flash",
    ]
    if subprocess.call(cmd) != 0:
        raise RuntimeError("erase_flash 失败；可按住 BOOT 再点 RST 进入下载模式后重试")
    print("[√] 擦除完成")
    time.sleep(0.5)


def flash_firmware(port, bin_path, flash_size="detect"):
    print(f"\n>>> 正在烧录 {os.path.basename(bin_path)} ...")
    print(f"    flash_size={flash_size}")
    for baud in ("921600", "460800"):
        cmd = [
            sys.executable, "-m", "esptool",
            "--chip", "esp32s3",
            "--port", port,
            "--baud", baud,
            "--before", "default_reset",
            "--after", "hard_reset",
            "write_flash",
            "-z",
            "--flash_mode", "dio",
            "--flash_freq", "80m",
            "--flash_size", flash_size,
            "0x0", bin_path,
        ]
        if subprocess.call(cmd) == 0:
            print("[√] 固件写入成功")
            return
    raise RuntimeError("烧录失败；可按住 BOOT 再点 RST 进入下载模式后重试")


def read_flash_size_mb(port):
    """用 esptool 读片内 Flash 容量（MB），失败返回 None。"""
    try:
        for subcmd in ("flash-id", "flash_id"):
            cmd = [
                sys.executable, "-m", "esptool", "--chip", "esp32s3",
                "--port", port, subcmd,
            ]
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
            text = (proc.stdout or "") + (proc.stderr or "")
            for line in text.splitlines():
                if "Detected flash size" in line:
                    if "16MB" in line:
                        return 16
                    if "8MB" in line:
                        return 8
                    if "4MB" in line:
                        return 4
            if "Detected flash size" in text:
                break
    except Exception:
        pass
    return None


def hint_partition_flash_mismatch(serial_out):
    if not serial_out or "partition" not in serial_out:
        return
    if "exceeds flash chip size 0x800000" in serial_out:
        print(
            "\n[!] 8MB Flash 板无法启动：固件内分区表按 16MB 划分（越界 0x800000）。\n"
            "    常见原因：firmware_sc_8.bin 只是 16M 包的副本，并非真 8M 分区构建。\n"
            "    处理：换用 8MB 专用 bin（firmware_8.bin），重新「初始化固件」。\n"
        )
    elif "Failed to verify partition table" in serial_out:
        print("\n[!] 分区表校验失败，MicroPython 无法启动，import yugege_robot 不会成功。\n")


def _serial_drain(ser, seconds=2.0):
    buf = b""
    t0 = time.time()
    while time.time() - t0 < seconds:
        if ser.in_waiting:
            buf += ser.read(ser.in_waiting)
        else:
            time.sleep(0.05)
    return buf.decode("utf-8", errors="replace")


def verify_board(port):
    """烧录后连机探测。与「主控激活」无关：未激活也可烧录成功；激活后才宜在 main 里调库。"""
    if not SERIAL_OK:
        print("[提示] 未安装 pyserial，跳过连机探测")
        return False
    print("\n>>> 连机探测（烧录成功即可；激活码在「激活主控」单独做）…")
    time.sleep(1.5)
    try:
        s = serial.Serial(port, 115200, timeout=0.25)
        boot = _serial_drain(s, 2.5)
        if boot.strip():
            print(boot)
        for _ in range(4):
            s.write(b"\r\x03\x03")
            time.sleep(0.3)
        s.write(b'import yugege_robot; print("yugege_robot OK")\r\n')
        time.sleep(1.2)
        tail = _serial_drain(s, 3.0)
        s.close()
        out = boot + tail
        if tail.strip() and tail.strip() != boot.strip():
            print(tail)
        hint_partition_flash_mismatch(out)

        if "Failed to verify partition table" in out or "exceeds flash chip size" in out:
            hint_partition_flash_mismatch(out)
            print("[FAIL] MicroPython 未启动，本次初始化不能算成功。")
            return False
        if "yugege_robot OK" in out:
            print("[√] 内置 SDK 可导入（库在固件内；若未激活，后续 main 调库仍可能报错）")
            return True
        if any(x in out for x in ("未激活", "require_activated", "ACTIVATE", "设备未激活")):
            print("[√] 固件正常；SDK 需先在 BlockForge「激活主控」后再在 main 里 import（与烧录无关）")
            return True
        if "BF_MAIN_RUNNING" in out or "tick " in out:
            print("[√] 固件已启动并在跑板载 main.py；激活后上传你自己的程序即可")
            return True
        if "Traceback" in out and "KeyboardInterrupt" not in out:
            print("[!] REPL 有异常，请「设备自检」或 Thonny 查看（不一定是未激活）")
            return False
        print("[√] 烧录已完成；若串口只见 main 输出，也属正常。下一步：激活主控 → 上传 main.py")
        return True
    except Exception as e:
        print("[提示] 连机探测跳过:", e)
        return False


def main():
    port = None
    force_fw = None
    if "--port" in sys.argv:
        i = sys.argv.index("--port")
        if i + 1 < len(sys.argv):
            port = sys.argv[i + 1]
    if "--firmware" in sys.argv:
        i = sys.argv.index("--firmware")
        if i + 1 < len(sys.argv):
            force_fw = sys.argv[i + 1]
    if not port:
        port = find_esp_port()
    if not port:
        port = input("请输入串口 (如 COM3): ").strip()
    if not port:
        sys.exit(1)

    flash_mb = read_flash_size_mb(port)
    bin_path = resolve_firmware(flash_mb, force_name=force_fw)
    flash_arg = f"{flash_mb}MB" if flash_mb else "detect"

    print("==============================================================================")
    print("  ESP32-S3 竞赛小车 — 初始化固件（按 Flash 自动选型）")
    print("  端口:", port)
    if flash_mb:
        print("  检测到 Flash:", flash_mb, "MB")
    else:
        print("  未读到 Flash 容量（烧录参数 flash_size=detect）")
    print("  将烧录:", os.path.basename(bin_path))
    bin_base = os.path.basename(bin_path)
    layout_hint = _firmware_layout_mb_hint(bin_base)
    if flash_mb == 8 and layout_hint == 16:
        print("  [警告] 8MB 板却选中了 16MB 布局包:", bin_base)
    if flash_mb == 16 and layout_hint == 8:
        print("  [警告] 16MB 板却选中了 8MB 布局包:", bin_base)
    if flash_mb == 8 and layout_hint is None:
        print("  [警告] 8MB 板但未选中明确的 8MB 固件（建议 firmware_8.bin）")
    print("==============================================================================")

    if "--full-erase" in sys.argv:
        erase_flash_chip(port)
    flash_firmware(port, bin_path, flash_arg)
    ok_probe = verify_board(port)
    if not ok_probe:
        print("\n[FAIL] 连机探测未通过（常见：8MB 板使用了 16MB 分区固件）。见上方说明。")
        sys.exit(2)
    print("\n完成。BlockForge 日常只需上传 main.py。")

    if "--no-pause" not in sys.argv and sys.platform == "win32":
        input("\n按回车关闭...")


if __name__ == "__main__":
    main()