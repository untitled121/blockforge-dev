# BlockForge 内置烧录工具链

本目录由 `npm run setup:toolchain` 生成，**不提交** `python/` 大文件到 git。

| 组件 | 用途 |
|------|------|
| 嵌入式 Python 3.12 | 运行 `firmware/tools/flash_auto.py` |
| mpremote | 日常上传 `main.py` |
| esptool | 初始化固件烧录 |
| pyserial | 串口 |

开发/打包前执行一次：

```powershell
npm run setup:toolchain
```

用户安装 **electron-builder 打好的 NSIS 包** 时无需再 `pip install`。