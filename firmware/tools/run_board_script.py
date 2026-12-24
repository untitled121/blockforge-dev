#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""在板端执行一段 Python（Raw REPL），与 device_check / upload 同路径，不用 mpremote soft-reset。"""
from __future__ import annotations

import argparse
import os
import sys

_TOOLS_DIR = os.path.dirname(os.path.abspath(__file__))
if _TOOLS_DIR not in sys.path:
    sys.path.insert(0, _TOOLS_DIR)

from pyboard_repl import Pyboard, PyboardError


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", required=True)
    ap.add_argument("--file", required=True, help="要在板端执行的 .py 源码")
    ap.add_argument("--no-pause", action="store_true")
    args = ap.parse_args()

    path = os.path.abspath(args.file)
    if not os.path.isfile(path):
        print(f"[FAIL] 脚本不存在: {path}", file=sys.stderr)
        return 2

    with open(path, encoding="utf-8") as f:
        src = f.read()

    pyb = Pyboard(args.port)
    try:
        pyb.open(soft_reset_on_enter=False)
        out = pyb.exec_(src.strip(), timeout=120.0)
        if out:
            print(out, end="" if out.endswith("\n") else "\n")
        return 0
    except PyboardError as e:
        print(f"[FAIL] {e}", file=sys.stderr)
        return 1
    finally:
        pyb.close(hard_reset=False)


if __name__ == "__main__":
    sys.exit(main())