#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
with open('mydemo_slot_0.py', 'w') as f:
    f.write('print("SLOT_RUN_OK")\n')
from mydemo_program import Program
for arg in ('mydemo_slot_0.py', 'mydemo_slot_0', 'slot_0', '0', '/mydemo_slot_0.py'):
    try:
        Program(arg).run()
        print('OK', arg)
    except Exception as e:
        print('FAIL', arg, type(e).__name__, e)
"""


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        print(pyb.exec_(SCRIPT, timeout=12.0))
    except PyboardError as e:
        print("FAIL", e)
        return 1
    finally:
        pyb.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())