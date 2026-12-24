#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
import _boot
print('_boot', [x for x in dir(_boot) if not x.startswith('_')])
for mod_name in ('mydemo_boot',):
    m = __import__(mod_name)
    for n in ('skip_boot', 'set_boot', 'run_boot', '_boot_done'):
        if hasattr(m, n):
            print(mod_name, n, getattr(m, n))
        elif hasattr(_boot, n):
            print('_boot', n, getattr(_boot, n))

# search set_boot in yugege / mydemo
import mydemo
for n in dir(mydemo):
    if 'boot' in n.lower() or 'slot' in n.lower() or 'program' in n.lower():
        print('mydemo', n, getattr(mydemo, n))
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