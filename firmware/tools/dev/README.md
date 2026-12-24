# 固件 / 串口调试脚本（非发行入口）

本目录仅供**开发与排障**，不会由 BlockForge 安装包或 `flash_auto.py` 调用。

| 类型 | 文件 |
|------|------|
| 固件 API 探测 | `probe_*.py` |
| 串口抓取 | `capture_serial_boot.py` |
| 读取板上 `main.py` | `read_main_now.py` |

从仓库根目录或任意 cwd 均可运行，例如：

```bash
python firmware/tools/dev/read_main_now.py --port COM4
```

依赖 `firmware/tools/` 下的 `pyboard_repl.py`、`vfs_board.py`（通过 `_bootstrap_tools_path.py` 加入 `sys.path`）。