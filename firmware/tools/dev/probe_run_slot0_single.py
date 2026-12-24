#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
with open('mydemo_slot_0.py', 'w') as f:
    f.write('print("SLOT_RUN_OK")\n')
from mydemo_program import Program
print('before run')
Program(0).run()
print('after run')
"""


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        out = pyb.exec_(SCRIPT, timeout=12.0)
        print(out)
        print("OK" if "SLOT_RUN_OK" in out else "MISSING SLOT_RUN_OK")
    except PyboardError as e:
        print("FAIL", e)
        return 1
    finally:
        pyb.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())