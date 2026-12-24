#!/usr/bin/env python3
import sys
import time

try:
    import serial
except ImportError:
    sys.exit("pip install pyserial")

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM3"
seconds = float(sys.argv[sys.argv.index("--seconds") + 1]) if "--seconds" in sys.argv else 18.0

s = serial.Serial(port, 115200, timeout=0.2)
s.setDTR(False)
time.sleep(0.05)
s.setDTR(True)
time.sleep(0.05)
s.setDTR(False)
buf = b""
t0 = time.time()
while time.time() - t0 < seconds:
    if s.in_waiting:
        buf += s.read(s.in_waiting)
    time.sleep(0.05)
s.close()
text = buf.decode("utf-8", errors="replace")
print(text)
print("--- markers ---")
for kw in (
    "BF_MAIN_RUNNING",
    "tick",
    "DRV8837",
    "mydemo_lic",
    "Traceback",
    "MPY: soft reboot",
):
    print(kw, "->", kw in text)