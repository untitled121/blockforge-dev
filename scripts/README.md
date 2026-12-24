# 开发与代码生成脚本

均在仓库根目录执行：`node scripts/<name>` 或 `npm run <script>`（见 `package.json`）。

## 板卡与发布

| 脚本 | npm 命令 | 作用 |
|------|----------|------|
| `setup-toolchain.js` | `setup:toolchain` | 内置 mpremote / esptool / Python 运行时 |
| `vendor-codemirror.js` | `vendor:codemirror` | 同步 CodeMirror 到 `src/renderer/vendor/` |
| `verify-dist-prereqs.js` | （`dist` 前置） | 打包前检查 firmware/ / runtime |

## 小车积木（仓库根 `blocks/`）

| 脚本 | npm 命令 | 作用 |
|------|----------|------|
| `block-sdk-paths.mjs` | — | 共享路径常量（被其它 gen 脚本 import） |
| `import-block-sdk-config.mjs` | `import:block-sdk-config` | 导入伙伴 block-sdk 配置 |
| `ingest-mixly-zips.mjs` | `ingest:mixly-zips` | 吸纳 Mixly zip → 解压流水线 |
| `unpack-block-zips.mjs` | `unpack:block-zips` | 解压 `blocks/zips/` |
| `analyze-mixly-zips.mjs` | — | 分析 Mixly 包结构 |
| `gen-mixly-module.mjs` | — | 单模块 Mixly → car 模块（被 gen-block-modules 调用） |
| `gen-block-modules.mjs` | `gen:block-modules` | 批量生成 `blocks/car/modules/*` |
| `gen-from-block-sdk-config.mjs` | `gen:sdk-blocks` | 从 block-sdk.config 生成 `car/*`，并链式调用 gen:ai-manifest |
| `gen-ai-manifest.mjs` | `gen:ai-manifest` / `gen:ai-blocks` | `agent/driver-api.manifest.json` + `ai/driver-api-manifest.js` + `block-registry.js` |
| `gen-car-blocks.mjs` | `gen:car-blocks` | 生成小车积木壳与 bundle |
| `verify-car-blocks.mjs` | — | 校验生成物与 config 一致（`sync-sdk` 末尾） |
| — | `sync-sdk` | `gen:sdk-blocks` + `verify-car-blocks` |
| `gen-ai-block-registry.mjs` | — | 已废弃，转调 `gen-ai-manifest.mjs` |
| `sync-firmware.mjs` | — | 已废弃占位（不再同步 on-device 明文库） |

## AI 联调

| 脚本 | 作用 |
|------|------|
| `test-ai-api.mjs` | 用本地 settings 测 AI 接口（无 Electron） |