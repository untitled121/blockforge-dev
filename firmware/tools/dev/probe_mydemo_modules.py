#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
import os
print('FILES', sorted(os.listdir('.')))

mods = (
    'mydemo', 'mydemo_boot', 'mydemo_program', 'mydemo_slots',
    'mydemo_robot', 'mydemo_gateway', 'yugege_policy', '_boot',
)
for mod in mods:
    try:
        m = __import__(mod)
        pub = sorted([x for x in dir(m) if not x.startswith('_')])
        print('MOD', mod, pub)
    except Exception as e:
        print('MOD', mod, 'FAIL', repr(e))

# policy / boot cfg hints
try:
    import mydemo
    for fn in ('policy_init', 'policy_require'):
        if hasattr(mydemo, fn):
            print('CALLABLE', fn, callable(getattr(mydemo, fn)))
except Exception as e:
    print('mydemo extra', repr(e))

for path in ('boot.py', 'main.py'):
    try:
        print(path, 'TEXT', open(path).read()[:160].replace('\n',' | '))
    except Exception as e:
        print(path, 'ERR', repr(e))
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