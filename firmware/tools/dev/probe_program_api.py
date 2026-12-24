#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
def show(obj, label):
    print('OBJ', label, type(obj))
    if hasattr(obj, '__doc__') and obj.__doc__:
        print('DOC', label, obj.__doc__[:200].replace('\n',' '))
    for name in dir(obj):
        if name.startswith('_'):
            continue
        try:
            v = getattr(obj, name)
        except Exception:
            continue
        kind = type(v).__name__
        if callable(v):
            print('  ', label, name, kind)
        else:
            print('  ', label, name, repr(v)[:80])

from mydemo_program import Program
from mydemo_slots import Slots, SLOT_COUNT
show(Program, 'Program')
show(Slots, 'Slots')
print('SLOT_COUNT', SLOT_COUNT)

import mydemo_boot as mb
show(mb, 'mydemo_boot')
if hasattr(mb, 'start'):
    print('start sig', getattr(mb.start, '__doc__', None))

# list slot files if any
import os
for n in sorted(os.listdir('.')):
    if 'slot' in n or 'program' in n:
        print('FILE', n)

slots = Slots()
show(slots, 'slots_inst')
"""


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        print(pyb.exec_(SCRIPT, timeout=30.0))
    except PyboardError as e:
        print("FAIL", e)
        return 1
    finally:
        pyb.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())