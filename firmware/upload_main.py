#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 main.py 写入板子并复位，由固件上电执行。"""
from __future__ import annotations

import argparse
import hashlib
import os
import sys

# BlockForge 可能从任意 cwd 调用本脚本，需保证同目录的 pyboard_repl 可导入
_TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if _TOOLS_DIR not in sys.path:
    sys.path.insert(0, _TOOLS_DIR)

from pyboard_repl import (
    Pyboard,
    PyboardError,
    board_vfs_diagnose,
    board_vfs_repair,
    is_oserror_84,
    verify_remote_exact,
    write_remote_file,
)

OSERROR_84_HINT = (
    "\n[说明] 板端 OSError: 84 多为 Flash 文件系统损坏或与分区不匹配。\n"
    "可试：flash_auto.py --full-erase --port <COM> --no-pause 后重新上传。\n"
)


def main():
    ap = argparse.ArgumentParser(description="上传 main.py 并复位")
    ap.add_argument("--port", required=True)
    ap.add_argument("--file", required=True)
    ap.add_argument("--remote", default="main.py")
    ap.add_argument("--no-pause", action="store_true")
    ap.add_argument("--no-repair", action="store_true")
    ap.add_argument("--no-reset", action="store_true", help="只写入，不复位")
    args = ap.parse_args()

    local_path = os.path.abspath(args.file)
    if not os.path.isfile(local_path):
        print(f"[FAIL] 本地文件不存在: {local_path}", file=sys.stderr)
        return 2

    remote = args.remote.replace("\\", "/").lstrip("/")
    with open(local_path, "rb") as f:
        data = f.read()

    sha = hashlib.sha256(data).hexdigest()[:16]
    print(f"[upload] {local_path}", flush=True)
    print(f"         -> /{remote} ({len(data)} bytes, sha256:{sha}) @ {args.port}", flush=True)

    def progress(done, total):
        pct = int(done * 100 / total) if total else 100
        print(f"\r  传输 {pct:3d}% ({done}/{total} B)", end="", flush=True)

    pyb = Pyboard(args.port)
    exit_code = 0
    try:
        print("[upload] 打开串口…", flush=True)
        pyb.open(soft_reset_on_enter=False)
        print("[upload] 已连接，写入文件", flush=True)

        diag = board_vfs_diagnose(pyb)
        print("\n[diag] 板载存储…", flush=True)
        for ln in diag.strip().splitlines():
            print("  ", ln)

        try:
            write_remote_file(pyb, remote, data, on_progress=progress)
            print(flush=True)
        except PyboardError as e1:
            if not is_oserror_84(str(e1)) or args.no_repair:
                raise
            print("\n[repair] 格式化数据分区…", flush=True)
            rep = board_vfs_repair(pyb)
            for ln in rep.strip().splitlines():
                print("  ", ln)
            if "MKFS_OK" not in rep:
                raise PyboardError("存储修复失败") from e1
            write_remote_file(pyb, remote, data, on_progress=progress)
            print(flush=True)

        print("\n[verify] 读回校验…", flush=True)
        verify_remote_exact(pyb, remote, data)
        print("[verify] VERIFY_MATCH 与本地文件一致", flush=True)

        print(
            "\n======== 上传结论 ========\n"
            "  [√] main.py 已写入板子\n"
            + (
                "  [→] 即将复位，由固件执行 /main.py\n"
                if not args.no_reset
                else "  [i] 未复位（--no-reset）\n"
            )
            + "==========================\n",
            flush=True,
        )
    except PyboardError as e:
        exit_code = 1
        print(f"\n[FAIL] {e}", file=sys.stderr, flush=True)
        if is_oserror_84(str(e)):
            print(OSERROR_84_HINT, file=sys.stderr)
    finally:
        pyb.close(hard_reset=(exit_code == 0 and not args.no_reset))
        if exit_code == 0 and not args.no_reset:
            print("[upload] 已复位", flush=True)
        else:
            print("[upload] 已关闭串口", flush=True)
    return exit_code


if __name__ == "__main__":
    sys.exit(main())