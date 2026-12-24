#!/usr/bin/env python3
"""写入 slot0 后硬复位，看串口是否出现 tick。"""
import sys
import time

try:
    import serial
except ImportError:
    sys.exit("pip install pyserial")

from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SYNC_SLOT = r"""
import _bootstrap_tools_path  # noqa: F401

import os
body = open('main.py','rb').read()
with open('mydemo_slot_0.py','wb') as f:
    f.write(body)
from mydemo_slots import Slots
print('SLOT0', Slots().list()['slots'][0])
"""


def hard_reset_and_capture(ser, seconds=10.0):
    ser.setDTR(False)
    time.sleep(0.05)
    ser.setDTR(True)
    time.sleep(0.05)
    ser.setDTR(False)
    buf = b""
    t0 = time.time()
    while time.time() - t0 < seconds:
        if ser.in_waiting:
            buf += ser.read(ser.in_waiting)
        time.sleep(0.05)
    return buf.decode("utf-8", errors="replace")


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        print(pyb.exec_(SYNC_SLOT, timeout=12.0))
    except PyboardError as e:
        print("SYNC FAIL", e)
        return 1
    finally:
        pyb.close(hard_reset=False)

    time.sleep(0.5)
    s = serial.Serial(port, 115200, timeout=0.2)
    text = hard_reset_and_capture(s, 12.0)
    s.close()
    print("--- hard reset capture ---")
    print(text)
    for kw in ("tick", "bare main", "BF boot", "DRV8837", "mydemo_lic"):
        print(kw, "->", kw in text)
    return 0


if __name__ == "__main__":
    sys.exit(main())