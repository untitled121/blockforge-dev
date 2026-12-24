# blocks — 竞赛小车积木域（单一目录）

与 **ESP32-S3 竞赛小车 SDK** 相关的契约、Mixly 包、Blockly 运行时与 AI 积木说明书，**全部在本目录**。

> 通用 IDE 积木（Arduino 等）仍在 `src/renderer/blocks/`。  
> 固件二进制与烧录工具仍在 `firmware/`。  
> AI 聊天面板（providers、panel）仍在 `src/renderer/ai/`。

## 布局

```text
blocks/
├── block-sdk.config.json      ★ 驱动 API + 积木主契约（伙伴维护）
├── block-sdk.schema.json
├── modules.manifest.json
├── agent/                     driver / tool manifest（driver 为生成物）
├── packages/  zips/  docs/    Mixly 参照与归档
├── car/                       IDE 加载的积木 + 生成器（多为生成物）
│   ├── blocks-api.js
│   ├── generators-api.js
│   ├── toolbox-categories.js
│   ├── toolbox.js             手写
│   ├── blocks-shell.js        手写
│   └── micropython-car.js     手写（帽子积木等）
└── ai/                        积木相关 AI 清单与 prompt 素材
    ├── driver-api-manifest.js   生成
    ├── block-registry.js        生成
    └── block-catalog.js 等      手写
```

## 更新

```bash
npm run sync-sdk
```

只改 `block-sdk.config.json`（及 packages），勿手改 `car/blocks-api.js`、`ai/driver-api-manifest.js` 等生成文件。

详见 [docs/sdk-pack-architecture.md](../docs/sdk-pack-architecture.md)。