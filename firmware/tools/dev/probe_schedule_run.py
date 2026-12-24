#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
import time
import threading

try:
    import serial
except ImportError:
    sys.exit("pip install pyserial")

from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

PREP = r"""
open('mydemo_slot_0.py','w').write('import time\nfor i in range(5):\n print("sched_tick", i)\n time.sleep(0.5)\n')
"""

RUN = r"""
import micropython
from mydemo_program import Program
def go():
    Program('mydemo_slot_0.py').run()
micropython.schedule(go, ())
print('scheduled')
"""


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        pyb.exec_(PREP, timeout=8.0)
        pyb.exec_(RUN, timeout=8.0)
    except PyboardError as e:
        print("FAIL", e)
        return 1
    finally:
        pyb.close(hard_reset=False)

    time.sleep(0.3)
    ser = serial.Serial(port, 115200, timeout=0.2)
    buf = b""
    t0 = time.time()
    while time.time() - t0 < 6:
        if ser.in_waiting:
            buf += ser.read(ser.in_waiting)
        time.sleep(0.05)
    ser.close()
    text = buf.decode("utf-8", errors="replace")
    print(text)
    print("sched_tick seen", "sched_tick" in text)
    return 0


if __name__ == "__main__":
    sys.exit(main())