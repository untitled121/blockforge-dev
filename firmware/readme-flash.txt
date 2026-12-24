BlockForge / 竞赛小车 — 固件刷写
================================

固件包（按板载 Flash 自动选择）：
  - firmware_16.bin    — 16MB Flash（新命名）
  - firmware_8.bin     — 8MB Flash（新命名）
  - 兼容旧名：firmware_sc.bin / firmware_sc_8.bin
  - MicroPython + LVGL + 全部板载 API（.py 已加密内置，外部不可见源码）
  - 分区布局须与板载 Flash 容量一致（8MB 与 16MB 不能混刷）。
    若启动日志出现 partition exceeds flash chip size 0x800000，需向伙伴索取 N8R8/8MB 版固件。

推荐：
  - BlockForge 顶栏「初始化固件」
  - 或 firmware/tools/flash_auto.py

日常编程：仅上传 main.py（不要向板子覆盖内置库）。

上传报 OSError: 84（无法 open 写文件）：
  - 多为 VFS 分区损坏或 8MB/16MB 分区表与芯片不一致。
  - 修复：python flash_auto.py --full-erase --port COMx --no-pause（会全盘擦除后重烧 firmware_sc.bin）。

首次使用加密 SDK：BlockForge 顶栏「激活主控」粘贴 MYD1 激活码
（板端 mydemo.license_apply("MYD1....")，见 license-api.json）。