# 积木与 API：工具类 vs 驱动类

| 类别 | 配置 / 说明位置 | 积木 |
|------|-----------------|------|
| **工具类** | `firmware/license-api.json`、`blocks/agent/tool-api.manifest.json` | 无 |
| **驱动类** | **`blocks/block-sdk.config.json`** | `bf_car_*` |

## AI 数据流

```text
blocks/block-sdk.config.json
  → gen:sdk-blocks → blocks/car/
  → gen:ai-manifest → blocks/agent/ + blocks/ai/
```

```bash
npm run sync-sdk
```

勿手改 `blocks/car/blocks-api.js`、`blocks/ai/driver-api-manifest.js`、`blocks/ai/block-registry.js`。

能力分组：`scripts/gen-ai-manifest.mjs` 内 `CAPABILITIES`。  
详见 [sdk-pack-architecture.md](./sdk-pack-architecture.md)、[blocks/README.md](../blocks/README.md)。