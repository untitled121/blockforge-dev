# delivery/ingest（伙伴内网摄入，不进入发行仓库）

伙伴若仍交付 **core_drivers** 源码，仅在**内网构建固件**时使用，用于打进 `firmware_sc.bin`。

**BlockForge 发行包**不含明文 `.py`，也不再向 `on-device/` 同步明文 `.py`。

构建出新 `firmware_sc.bin` 后：

1. 替换 `firmware/firmware_sc.bin`
2. 更新 `firmware/SDK_VERSION.json` 的 `version`
3. 更新 `blocks/block-sdk.config.json` / `npm run gen:sdk-blocks`（若积木 API 有变）