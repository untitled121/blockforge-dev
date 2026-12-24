#!/usr/bin/env python3
"""Slot0 写入一次性 print，调用 Program(0).run()，串口并读输出。"""
import sys
import threading
import time

try:
    import serial
except ImportError:
    sys.exit("pip install pyserial")

from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

PREP = r"""
import _bootstrap_tools_path  # noqa: F401

with open('mydemo_slot_0.py', 'w') as f:
    f.write('print("SLOT_RUN_OK")\n')
from mydemo_slots import Slots
print('prep', Slots().list()['slots'][0])
"""

RUN = r"""
from mydemo_program import Program
Program(0).run()
"""


def drain(ser, bucket, seconds=5.0):
    t0 = time.time()
    while time.time() - t0 < seconds:
        if ser.in_waiting:
            bucket.append(ser.read(ser.in_waiting))
        time.sleep(0.03)


def main():
    pyb = Pyboard(port)
    chunks = []
    reader = None
    ser = None
    try:
        pyb.open()
        print(pyb.exec_(PREP, timeout=10.0))
        pyb.close(hard_reset=False)
    except PyboardError as e:
        print("prep fail", e)
        return 1

    time.sleep(0.3)
    ser = serial.Serial(port, 115200, timeout=0.2)
    bucket = []
    reader = threading.Thread(target=drain, args=(ser, bucket, 8.0), daemon=True)
    reader.start()

    pyb2 = Pyboard(port)
    try:
        pyb2.open()
        # run() 会阻塞直到脚本结束；一次性 print 应很快返回
        out = pyb2.exec_(RUN, timeout=8.0)
        print("exec out:", out)
    except PyboardError as e:
        print("run fail", e)
    finally:
        pyb2.close()

    reader.join(timeout=2.0)
    ser.close()
    text = b"".join(bucket).decode("utf-8", errors="replace")
    print("--- serial during run ---")
    print(text)
    print("SLOT_RUN_OK ->", "SLOT_RUN_OK" in text or "SLOT_RUN_OK" in out if 'out' in dir() else False)
    return 0


if __name__ == "__main__":
    sys.exit(main())