#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
with open('mydemo_slot_0.py','w') as f:
    f.write('print("BOOT_START_SLOT")\n')
import mydemo_boot as mb
for args in ((), (False,), (True,), (0,), ('mydemo_slot_0.py',)):
    try:
        r = mb.start(*args)
        print('start', args, '->', repr(r))
        break
    except Exception as e:
        print('start', args, 'FAIL', type(e).__name__, e)
"""


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        print(pyb.exec_(SCRIPT, timeout=15.0))
    except PyboardError as e:
        print("FAIL", e)
        return 1
    finally:
        pyb.close(hard_reset=False)
    return 0


if __name__ == "__main__":
    sys.exit(main())