#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = "COM4"
if "--port" in sys.argv:
    port = sys.argv[sys.argv.index("--port") + 1]

pyb = Pyboard(port)
try:
    pyb.open()
    print(pyb.exec_(
        "import os, uhashlib, ubinascii\n"
        "b=open('main.py','rb').read()\n"
        "print('SIZE', len(b))\n"
        "print('SHA', ubinascii.hexlify(uhashlib.sha256(b).digest()).decode()[:16])\n"
        "print('BODY')\n"
        "print(b.decode())\n",
        timeout=12,
    ))
except PyboardError as e:
    print("FAIL", e)
    sys.exit(1)
finally:
    pyb.close()
