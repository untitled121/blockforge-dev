# firmware — 固件与板端资源（与 BlockForge 同仓共研）

| 内容 | 路径 | 说明 |
|------|------|------|
| **固件镜像** | `firmware_16.bin`、`firmware_8.bin` | 按板载 Flash 二选一；兼容旧名 `firmware_sc*.bin` |
| **版本契约** | `SDK_VERSION.json` | 与积木 `block-sdk.config` 对齐 |
| **积木源** | `blocks/` | block/generator/xml/config |
| **烧录 / 上传** | `tools/flash_auto.py`、`tools/upload_main.py` | IDE「初始化固件」「上传」调用 |

## 目录

```text
firmware/
├── firmware_8.bin / firmware_16.bin   固件镜像
├── SDK_VERSION.json   版本与容量映射
├── 固件说明.md
├── tools/             烧录、上传、串口库
│   └── dev/           排障脚本（见 dev/README.md）
├── blocks/            积木包与 config（见 blocks/README.md）
├── docs/              交付与内测说明
├── delivery/ingest/   驱动打入固件的内网构建（不进发行明文库）
├── on-device/         已废弃占位
└── archive/           历史 zip 备份
```

## 日常流程

1. **新板 / 救砖**：IDE「初始化固件」或 `tools/flash_auto.py`（自动选 8M/16M）
2. **改程序**：BlockForge 生成 `main.py` → 上传
3. **更新 API**：换 bin + 更新 `SDK_VERSION.json` → `npm run gen:sdk-blocks`

架构见仓库 [docs/小车与固件平台架构.md](../docs/小车与固件平台架构.md)。