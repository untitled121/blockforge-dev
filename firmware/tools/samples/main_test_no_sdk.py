# BlockForge 裸测试 — 不 import 固件内加密库（yugege_robot 等）
# 用途：确认「上传 main.py → 复位 → 跑用户脚本」链路正常。
# 成功标志：串口监视器每秒一行 tick N，且无 [Robot] DRV8837 / 电机动作。

import time

print("=== bare main (no SDK) ===")

n = 0
while True:
    print("tick", n)
    n += 1
    time.sleep(1)