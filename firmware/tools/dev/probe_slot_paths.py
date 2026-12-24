#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
from mydemo_slots import validate_slot, validate_name, Slots
import os

for i in range(3):
    try:
        print('validate_slot', i, validate_slot(i))
    except Exception as e:
        print('validate_slot', i, e)

for n in ('main', 'main.py', '', 'a', 'slot0'):
    try:
        print('validate_name', repr(n), validate_name(n))
    except Exception as e:
        print('validate_name', repr(n), e)

# try writing slot file directly
body = open('main.py').read()
path = 'mydemo_slot_0.py'
with open(path, 'w') as f:
    f.write(body)
print('wrote', path, os.stat(path)[6])
s = Slots()
print('after write', s.list())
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