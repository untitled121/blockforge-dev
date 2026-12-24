#!/usr/bin/env python3
"""探测：软复位后是否执行 VFS 的 boot.py / main.py"""
import sys
import time

try:
    import serial
except ImportError:
    sys.exit("pip install pyserial")

port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv else "COM4"

s = serial.Serial(port, 115200, timeout=0.2)
time.sleep(0.3)
s.write(b"\r\x03\x03\r\x03\x03")
time.sleep(0.4)
while s.in_waiting:
    s.read(s.in_waiting)
# friendly REPL soft reboot
s.write(b"\x04")
time.sleep(2.5)
buf = b""
t0 = time.time()
while time.time() - t0 < 8:
    if s.in_waiting:
        buf += s.read(s.in_waiting)
    time.sleep(0.05)
s.close()
text = buf.decode("utf-8", errors="replace")
print("--- soft reset capture ---")
print(text)
for kw in ("BF boot", "bare main", "tick", "DRV8837", "mydemo_lic"):
    print(kw, "->", kw in text)