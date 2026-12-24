#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
设备自检（三项）：
  1. 固件是否已成功烧录（REPL + 内置 yugege SDK 是否存在）
  2. 主控是否已激活（能否正常 import / 调用 yugege_robot）
  3. 平台 main 是否能写入板载存储（与上传同路径探测）
"""
from __future__ import annotations

import argparse
import hashlib
import os
import sys

_TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if _TOOLS_DIR not in sys.path:
    sys.path.insert(0, _TOOLS_DIR)

from pyboard_repl import Pyboard, PyboardError, board_vfs_diagnose

_UNACTIVATED_MARKERS = ("未激活", "require_activated", "ACTIVATE", "设备未激活", "not activated")

_PROBE_BOARD = r"""
import sys
print("MPY", sys.version.split(";")[0] if sys.version else "?")
try:
    import yugege_robot as yr
    ver = getattr(yr, "version", None)
    if callable(ver):
        print("SDK_VERSION", ver())
    else:
        print("SDK_VERSION", ver)
    print("SDK_MODULE", "OK")
except ImportError as e:
    print("SDK_MODULE", "ImportError", repr(e))
except Exception as e:
    print("SDK_MODULE", "FAIL", repr(e))

activated = None
lic_mod = None
try:
    import mydemo as m
    lic_mod = "mydemo"
    if hasattr(m, "activated"):
        activated = bool(m.activated())
except Exception:
    pass
print("LIC_MOD", lic_mod)
print("LIC_ACTIVATED", repr(activated))

try:
    import yugege_robot
    print("SDK_IMPORT", "OK")
except Exception as e:
    print("SDK_IMPORT", repr(e))
"""


def _upload_path_probe(pyb) -> tuple[bool, str]:
    """与上传相同的用户区：写入临时文件并读回校验。"""
    token = hashlib.sha256(b"blockforge-upload-probe").hexdigest()[:24]
    script = f"""
import os, uhashlib, ubinascii
path = ".__bf_upload_probe"
data = {token!r}
with open(path, "w") as f:
    f.write(data)
try:
    import esp
    esp.sync()
except Exception:
    pass
with open(path) as f:
    back = f.read()
digest = ubinascii.hexlify(uhashlib.sha256(back.encode()).digest()).decode()
os.remove(path)
print("UP_PROBE_OK", back == data, digest)
"""
    out = pyb.exec_(script.strip(), timeout=12.0)
    ok = "UP_PROBE_OK True" in out
    detail = out.strip().splitlines()[-1] if out.strip() else out
    return ok, detail


def run_check(port: str) -> int:
    codes: list[str] = []
    pyb = Pyboard(port)
    try:
        print(f"[check] 端口 {port}\n", flush=True)

        # --- 1. 固件 ---
        print("── 1/3 固件（是否已成功烧录）──", flush=True)
        try:
            pyb.open(soft_reset_on_enter=False)
        except PyboardError as e:
            print(f"  [×] 无法连接 REPL：{e}", flush=True)
            codes.append("REPL_FAIL")
            _print_verdict(codes)
            return 1
        print("  [√] 串口 / Raw REPL 正常", flush=True)
        codes.append("REPL_OK")

        fw = pyb.exec_(_PROBE_BOARD.strip(), timeout=14.0)
        for ln in fw.splitlines():
            print("  ", ln, flush=True)

        if "SDK_MODULE OK" in fw:
            codes.append("FW_OK")
        elif "SDK_MODULE ImportError" in fw:
            codes.append("FW_BAD")
        elif "REPL_OK" in codes:
            codes.append("FW_PARTIAL")

        if "LIC_ACTIVATED True" in fw:
            codes.append("LICENSED")
        elif "LIC_ACTIVATED False" in fw:
            codes.append("NEED_LICENSE")

        if "SDK_IMPORT OK" in fw:
            codes.append("SDK_OK")
        elif "SDK_IMPORT" in fw:
            if any(m in fw for m in _UNACTIVATED_MARKERS):
                codes.append("NEED_LICENSE")

        # --- 2. 激活与库 ---
        print("\n── 2/3 主控激活（能否调用 yugege 库）──", flush=True)
        if "LICENSED" in codes and "SDK_OK" in codes:
            print("  [√] 已激活，yugege_robot 可 import（main 里可调用库）", flush=True)
        elif "LICENSED" in codes:
            print("  [√] 已激活；若 import 仍失败，请看上方 SDK_IMPORT 报错", flush=True)
        elif "NEED_LICENSE" in codes:
            print("  [!] 未激活或未通过库校验 — 请 BlockForge「激活主控」（与烧录固件无关）", flush=True)
        elif "SDK_OK" in codes:
            print("  [√] yugege_robot 可 import", flush=True)
        elif "FW_OK" in codes or "REPL_OK" in codes:
            print("  [×] 无法确认激活/SDK — 请查看上方 SDK_IMPORT / LIC_* 行", flush=True)
        else:
            print("  [×] 固件异常，跳过激活判断", flush=True)

        # --- 3. main 可烧录 ---
        print("\n── 3/3 平台 main 能否写入板载 ──", flush=True)
        diag = board_vfs_diagnose(pyb)
        for ln in diag.strip().splitlines():
            if ln.strip().startswith("PARTS_ERR"):
                continue
            print("  ", ln, flush=True)

        if "PROBE_OK" not in diag:
            print("  [×] 用户区不可写（上传 main.py 会失败，常见 OSError:84）", flush=True)
            codes.append("VFS_BAD")
        else:
            print("  [√] 用户区基础 probe 通过", flush=True)
            up_ok, up_detail = _upload_path_probe(pyb)
            print("  ", up_detail, flush=True)
            if up_ok:
                print("  [√] 写入/读回校验通过（与上传 main 同机制）", flush=True)
                codes.append("MAIN_UPLOAD_OK")
            else:
                print("  [×] 写入探测失败", flush=True)
                codes.append("MAIN_UPLOAD_BAD")

        main_info = pyb.exec_(
            "import os\n"
            "try:\n"
            " s=os.stat('main.py')[6]\n"
            " h=open('main.py').read(120).replace(chr(10),' | ')\n"
            " print('MAIN_ON_BOARD', s, h)\n"
            "except OSError:\n"
            " print('MAIN_ON_BOARD', -1, '')\n",
            timeout=8.0,
        )
        for ln in main_info.splitlines():
            if ln.startswith("MAIN_ON_BOARD"):
                parts = ln.split(" ", 2)
                if len(parts) >= 2 and parts[1] != "-1":
                    print(f"  [i] 当前板载 main.py：{parts[1]} 字节", flush=True)
                    if len(parts) >= 3 and parts[2]:
                        print(f"  [i] 开头：{parts[2][:200]}", flush=True)
                else:
                    print("  [i] 板载尚无 main.py（自检通过后可直接上传）", flush=True)

    except PyboardError as e:
        print(f"\n[FAIL] {e}", file=sys.stderr, flush=True)
        codes.append("REPL_FAIL")
        _print_verdict(codes)
        return 1
    finally:
        pyb.close(hard_reset=False)

    _print_verdict(codes)
    if "REPL_FAIL" in codes or "FW_BAD" in codes:
        return 1
    if "VFS_BAD" in codes or "MAIN_UPLOAD_BAD" in codes:
        return 1
    return 0


def _print_verdict(codes: list[str]) -> None:
    print("\n======== 自检结论 ========", flush=True)

    print("【固件烧录】", flush=True)
    if "REPL_OK" in codes and "FW_OK" in codes:
        print("  [√] 固件已就绪（REPL + 内置 yugege SDK）", flush=True)
    elif "REPL_OK" in codes and "FW_PARTIAL" in codes:
        print("  [!] REPL 正常，SDK 模块状态异常 — 看日志 SDK_MODULE 行", flush=True)
    elif "REPL_OK" in codes:
        print("  [!] REPL 正常，未确认 SDK — 需「初始化固件」或检查固件包", flush=True)
    else:
        print("  [×] 未连通或固件未启动", flush=True)

    print("【主控激活 / 调用库】", flush=True)
    if "LICENSED" in codes and "SDK_OK" in codes:
        print("  [√] 已激活，main 中可调用 yugege_robot", flush=True)
    elif "LICENSED" in codes:
        print("  [!] 显示已激活，但 import 未完全通过 — 看 SDK_IMPORT", flush=True)
    elif "NEED_LICENSE" in codes:
        print("  [!] 未激活 — 点「激活主控」后再上传含库的 main", flush=True)
    elif "SDK_OK" in codes:
        print("  [√] 库可 import", flush=True)
    else:
        print("  [×] 无法调用库 — 先烧录固件，再激活", flush=True)

    print("【上传 main.py】", flush=True)
    if "MAIN_UPLOAD_OK" in codes:
        print("  [√] 板载存储可写，平台可烧录 main", flush=True)
    elif "VFS_BAD" in codes or "MAIN_UPLOAD_BAD" in codes:
        print("  [×] 无法可靠写入 — 尝试初始化固件「全片擦除」或换匹配 Flash 的固件", flush=True)
    elif "REPL_OK" in codes:
        print("  [×] 未通过写入探测", flush=True)

    print("==========================\n", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", required=True)
    ap.add_argument("--no-pause", action="store_true")
    args = ap.parse_args()
    return run_check(args.port)


if __name__ == "__main__":
    sys.exit(main())