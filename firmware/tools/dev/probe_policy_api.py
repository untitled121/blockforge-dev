#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
import os, sys, micropython
print('MPY', sys.version)
print('MAIN_SZ', os.stat('main.py')[6])
print('BOOT_PY', 'boot.py' in os.listdir('.'))

for mod in ('mydemo', 'yugege_policy', 'yugege_lic'):
    try:
        m = __import__(mod)
        pub = sorted([x for x in dir(m) if not x.startswith('_')])
        print('MOD', mod, pub)
    except Exception as e:
        print('MOD', mod, 'FAIL', repr(e))

try:
    import yugege_robot
    Y = yugege_robot.YugegeRobot
    print('YugegeRobot methods sample', [x for x in dir(Y) if 'boot' in x.lower() or 'demo' in x.lower() or 'policy' in x.lower() or 'main' in x.lower()][:20])
except Exception as e:
    print('YugegeRobot', repr(e))

# 不跑 infinite loop：只 compile
src = open('main.py').read()
compile(src, 'main.py', 'exec')
print('MAIN_COMPILE_OK')
"""


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        print(pyb.exec_(SCRIPT, timeout=20.0))
    except PyboardError as e:
        print("FAIL", e)
        return 1
    finally:
        pyb.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())