#!/usr/bin/env python3
import _bootstrap_tools_path  # noqa: F401

import sys
from pyboard_repl import Pyboard, PyboardError

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

SCRIPT = r"""
try:
    import _thread
    print('has_thread', True)
except Exception as e:
    print('has_thread', False, e)

open('mydemo_slot_0.py','w').write('import time\nfor i in range(3):\n print("thread_tick", i)\n time.sleep(0.3)\n')

from mydemo_program import Program

def worker():
    Program('mydemo_slot_0.py').run()

try:
    import _thread
    _thread.start_new_thread(worker, ())
    print('thread_started')
except Exception as e:
    print('thread_fail', e)
import time
time.sleep(2)
print('done_wait')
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
        pyb.close(hard_reset=False)
    return 0


if __name__ == "__main__":
    sys.exit(main())