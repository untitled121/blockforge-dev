# SDK 积木包架构（`blocks/` 单一目录）

## 目录角色

```text
blocks/                           # ★ 竞赛小车积木域（仓库根目录）
├── block-sdk.config.json         驱动类主契约
├── agent/
│   ├── driver-api.manifest.json    生成
│   └── tool-api.manifest.json      工具类边界（手写）
├── packages/  zips/  docs/
├── car/                            Blockly 运行时（生成 + 手写）
└── ai/                             积木 AI 清单（生成 + 手写）

firmware/                           # 板端交付（bin、烧录、license-api）
src/renderer/blocks/                # 通用板卡积木（Arduino 等，非小车 SDK）
src/renderer/ai/                    # AI 聊天壳（panel、client）；积木素材在 blocks/ai/
```

## 两类 API

| 类别 | 配置源 | 产物 | AI 行为 |
|------|--------|------|---------|
| **工具类** | `firmware/license-api.json`、`blocks/agent/tool-api.manifest.json` | IDE 菜单/主进程 | 勿生成积木 |
| **驱动类** | `blocks/block-sdk.config.json` | `bf_car_*` + `robot.*` | 输出 workspace JSON |

## 维护流程

1. 只改 `blocks/block-sdk.config.json`（及必要时 Mixly 包）。
2. **`npm run sync-sdk`**
3. 重启 BlockForge。

## 生成链

```mermaid
flowchart LR
  CFG[block-sdk.config.json]
  CFG --> GEN[gen-from-block-sdk-config.mjs]
  GEN --> CAR[blocks/car/]
  GEN --> MAN[gen-ai-manifest.mjs]
  MAN --> AJ[blocks/agent/driver-api.manifest.json]
  MAN --> AI[blocks/ai/]
  CAR --> IDE[Electron index.html 加载]
  AI --> PROMPT[src/renderer/ai/prompt.js]
```

## 相关文档

- [blocks/README.md](../blocks/README.md) — 本目录说明  
- [ai-blocks-api.md](./ai-blocks-api.md) — 工具类 vs 驱动类  
- [car-blocks.md](./car-blocks.md) — `blocks/car/` 文件说明  