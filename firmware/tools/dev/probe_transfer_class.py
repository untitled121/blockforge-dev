#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
from mydemo_transfer import Transfer
from mydemo_download import Download, Service

def dump(cls, label):
    print(label, 'attrs', [x for x in dir(cls) if not x.startswith('_')])

dump(Transfer, 'Transfer')
dump(Download, 'Download')
dump(Service, 'Service')

# NO_TRANSFER const
import mydemo_transfer as mt
import mydemo_download as md
print('NO_TRANSFER t/d', getattr(mt, 'NO_TRANSFER', None), getattr(md, 'NO_TRANSFER', None))

# read main into slot 0 via Transfer if possible
src = open('main.py','rb').read()
print('main bytes', len(src))

for cls in (Transfer, Download):
    for name in dir(cls):
        if name.startswith('_'):
            continue
        v = getattr(cls, name)
        if callable(v):
            print('callable', cls.__name__, name)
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