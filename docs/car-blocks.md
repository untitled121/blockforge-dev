# 竞赛小车积木 — 文件架构

BlockForge 里的小车积木**不依赖任何第三方 IDE**，命名统一为 `bf_car_*`，对应固件内置 `robot` API（`YugegeRobot`，无明文 `.py`）。

**根目录**：[`blocks/`](../blocks/README.md)

## 目录 `blocks/car/`

| 文件 | 性质 | 说明 |
|------|------|------|
| `blocks-shell.js` | 手写 | 程序壳 + **寻迹**五块 |
| `blocks-api.js` | **自动生成** | SDK 全量积木 |
| `generators-api.js` | **自动生成** | Python 生成 |
| `toolbox-categories.js` | **自动生成** | 左侧 12 类 |
| `toolbox.js` | 手写 | 拼「竞赛小车」根分类 |
| `micropython-car.js` | 手写 | 须在 `generators-api.js` **之前**加载 |

契约源：**[`blocks/block-sdk.config.json`](../blocks/block-sdk.config.json)**

```bash
npm run sync-sdk
```

更完整的固件流程见 [小车与固件平台架构.md](./小车与固件平台架构.md)。