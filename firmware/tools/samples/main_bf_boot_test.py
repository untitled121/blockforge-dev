# BlockForge 新固件验收 — 应在上电/上传复位后看到此行
import time
print("BF_MAIN_RUNNING")
n = 0
while True:
    print("tick", n)
    n += 1
    time.sleep(1)