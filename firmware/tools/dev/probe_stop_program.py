#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
mods = ('mydemo_program', 'mydemo_download', 'mydemo_gateway', 'mydemo_boot', 'mydemo_robot')
for m in mods:
    try:
        mod = __import__(m)
        for name in dir(mod):
            if 'stop' in name.lower() or 'kill' in name.lower() or 'abort' in name.lower():
                print(m, name, getattr(mod, name))
    except Exception as e:
        print(m, 'FAIL', e)

from mydemo_program import Program
for name in dir(Program):
    if 'stop' in name.lower() or 'run' in name.lower():
        print('Program', name)
try:
    p = Program('mydemo_slot_0.py')
    for name in dir(p):
        if 'stop' in name.lower():
            print('inst', name)
except Exception as e:
    print('inst fail', e)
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