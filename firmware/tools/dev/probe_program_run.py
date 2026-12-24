#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
from mydemo_slots import Slots
from mydemo_program import Program

s = Slots()
print('SLOTS', s.list())

# Program 构造需要 1 个参数（槽位或名称）
for init in (0, 1, 'main', 'main.py'):
    try:
        p = Program(init)
        print('Program', init, 'OK methods', [x for x in dir(p) if not x.startswith('_')])
        try:
            r = p.run()
            print('  run() ->', repr(r))
        except Exception as e:
            print('  run() FAIL', type(e).__name__, e)
    except Exception as e:
        print('Program', init, 'FAIL', type(e).__name__, e)

# inspect slot path convention
import os
for i in range(3):
    path = '/mydemo_slot_%d.py' % i
    print(path, 'exists', path.lstrip('/') in os.listdir('.'))
"""


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        print(pyb.exec_(SCRIPT, timeout=25.0))
    except PyboardError as e:
        print("FAIL", e)
        return 1
    finally:
        pyb.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())