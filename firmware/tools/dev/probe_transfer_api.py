#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
for mod in ('mydemo_transfer', 'mydemo_download', 'mydemo_gateway', 'mydemo_program', 'mydemo_slots'):
    try:
        m = __import__(mod)
        print('MOD', mod, [x for x in dir(m) if not x.startswith('_')])
    except Exception as e:
        print('MOD', mod, 'FAIL', e)

from mydemo_slots import Slots
s = Slots()
for name in ('write', 'save', 'put', 'upload', 'store', 'set', 'install', 'load'):
    if hasattr(s, name):
        print('Slots has', name)

from mydemo_program import Program
for name in ('write', 'save', 'install', 'load', 'deploy', 'from_file', 'from_main'):
    if hasattr(Program, name):
        print('Program has', name, 'on class')
    try:
        p = Program(0)
        if hasattr(p, name):
            print('Program inst has', name)
    except Exception as e:
        print('Program(0) fail', e)
        break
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