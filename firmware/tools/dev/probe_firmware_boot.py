#!/usr/bin/env python3
"""在 Raw REPL 内探测 firmware_sc 启动链路与可用 API。"""
import sys

from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
import _bootstrap_tools_path  # noqa: F401

import os, sys
print('BOARD', getattr(sys, 'implementation', None))
print('LIST', sorted(os.listdir('.'))[:30])
for p in ('boot.py', 'main.py', 'main.mpy'):
    print(p, 'exists', p in os.listdir('.'))
try:
    print('MAIN_HEAD', open('main.py').read()[:120].replace('\n',' | '))
except Exception as e:
    print('MAIN_HEAD', repr(e))

for mod in ('mydemo', 'yugege_policy', 'yugege_lic', 'yugege_robot'):
    try:
        m = __import__(mod)
        attrs = [x for x in dir(m) if not x.startswith('_')][:25]
        print('MOD', mod, attrs)
    except Exception as e:
        print('MOD', mod, 'FAIL', repr(e))

# 手动执行用户 main
print('--- exec main.py ---')
try:
    exec(open('main.py').read(), {'__name__': '__main__'})
except Exception as e:
    import traceback
    traceback.print_exc()
"""


def main():
    pyb = Pyboard(port)
    try:
        pyb.open()
        out = pyb.exec_(SCRIPT, timeout=25.0)
        print(out)
    except PyboardError as e:
        print("FAIL", e, file=sys.stderr)
        return 1
    finally:
        pyb.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())