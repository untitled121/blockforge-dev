# Windows 启动 BlockForge

## 现象

```text
'electron' 不是内部或外部命令
```

说明 **尚未安装依赖**，或 **Electron 主程序没下载完**（`node_modules/electron` 不完整）。

## 步骤（在项目根目录执行）

### 1. 安装 Node.js 18+

确认：`node -v`、`npm -v` 有输出。

### 2. 关闭占用

- 关掉其它正在跑的 `npm install`
- 关掉已打开的 BlockForge / Electron 窗口
- 若杀毒软件锁定 `node_modules`，可暂时排除本目录

### 3. 安装依赖（国内建议镜像）

PowerShell：

```powershell
cd K:\32\32tools\blockforge-dev
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
```

若仍报 `Electron failed to install` 或 `EBUSY`：

```powershell
# 删掉损坏的 electron 后再装
Remove-Item -Recurse -Force node_modules\electron -ErrorAction SilentlyContinue
npm install electron@31.7.7 --save-dev
```

仍失败时，可 **整目录重装**：

```powershell
Remove-Item -Recurse -Force node_modules
npm install
```

### 4. 安装内置烧录工具链（离线版 · 只需一次）

```powershell
npm run setup:toolchain
```

会在 `vendor/runtime/python/` 下载嵌入式 Python，并安装 **mpremote、esptool、pyserial**。  
BlockForge 优先使用内置工具，**不需要**用户再 `pip install`。  
打包 `npm run dist` 时会把 `vendor/runtime` 打进安装包。

### 5. 启动

```powershell
npm start
```

`package.json` 已改为 `npx electron .`，不依赖全局 `electron` 命令。

右下角应显示 **「内置 mpremote x.x · firmware」**（或工具链路径提示）。

可选串口模块：

```powershell
npm install serialport
npx electron-rebuild
```

## 仅调试界面（不装 Electron）

```powershell
python -m http.server 8899
```

浏览器打开：`http://127.0.0.1:8899/src/renderer/index.html`（无上传/固件）。