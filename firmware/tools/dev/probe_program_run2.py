#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
with open('mydemo_slot_0.py', 'w') as f:
    f.write('print("SLOT_RUN_OK")\n')

from mydemo_program import Program

cases = [
    ('run0', lambda: Program(0).run()),
    ('run0s', lambda: Program(0).run('')),
    ('run0main', lambda: Program(0).run('main')),
    ('run0file', lambda: Program(0).run('mydemo_slot_0.py')),
    ('Pstr0', lambda: Program('0').run()),
    ('Pname', lambda: Program('main').run()),
]
for label, fn in cases:
    try:
        fn()
        print(label, 'OK')
    except Exception as e:
        print(label, 'FAIL', type(e).__name__, e)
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
        pyb.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())