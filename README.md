# BlockForge 积木工坊

面向 **ESP32-S3 竞赛小车（MicroPython 快传）** 的图形化客户端：  
拖积木或手写 Python → 上传 `main.py` → 板载固件（`firmware_sc.bin`，内置 API、无明文 `.py`）解释执行。

> **统一客户端重新设计**见 [docs/client-redesign.md](docs/client-redesign.md)；与固件伙伴对接见 [docs/firmware-contract.md](docs/firmware-contract.md)。

在线体验：<https://untitled121.github.io/bf-demo/>（不用安装，能拖积木和生成代码，编译烧录需要桌面端）

从零自研，不是 Mixly 的 fork，原因见 [docs/ip-notes.md](docs/ip-notes.md)。

## 功能

- 10 类积木、28 个自研硬件积木，外加 Blockly 内置的逻辑/循环/数学/文本/变量
- 固定板卡 **ESP32-S3 竞赛小车**，工具箱按小车能力配置
- ESP32 网络积木：连 WiFi、读 IP、信号强度、HTTP GET/POST
- MQTT 积木：连接、发布、订阅、维持在线、读取消息
- 内置示例将随小车积木补齐
- 编译前检查：板卡能力、引脚冲突、未注册积木、缺帽子块，致命项直接拦住
- 工程保存为 `.bfproj`（JSON），支持自动恢复
- 串口监视器

## 快速开始

需要 Node.js 18+。

```bash
git clone https://github.com/untitled121/blockforge-dev.git
cd blockforge-dev
npm install
npm run setup:toolchain   # Windows：内置 mpremote / esptool / pyserial，离线烧录
npm start
```

小车板 **无需** 再单独 `pip install`。详见 [docs/setup-windows.md](docs/setup-windows.md)。

### 只想看界面，不装 Electron

```bash
python -m http.server 8899
```

浏览器打开 <http://127.0.0.1:8899/src/renderer/index.html>。能拖积木、看生成代码、存工程，只是碰不到串口和本地编译器。

### ESP32-S3 小车（MicroPython）

- 内置工具链：`npm run setup:toolchain`（开发）或安装 `npm run dist` 打好的安装包（用户）
- 顶栏：**初始化固件** → **上传** `main.py`

### 串口依赖

串口用的是原生模块，需要按 Electron 的 ABI 重编译：

```bash
npm install serialport
npx electron-rebuild
```

不装也能用，只是串口会提示"模块未就绪"，不影响积木和代码生成。

## 目录结构

```
boards/              板卡描述（JSON）
profiles/            能力档案（工具箱 / 运行时组合）
build/               发布构建：板卡汇总、Web 打包、压缩
scripts/             开发脚本（小车积木生成、工具链），见 scripts/README.md
firmware/            固件镜像、烧录/上传脚本、积木源（与 IDE 同仓），见 firmware/README.md
src/main/            Electron 主进程（窗口、串口、MicroPython 上传）
src/renderer/        界面（可用浏览器单独打开 index.html）
  blocks/            Arduino 系积木外观
  generators/        Arduino / MicroPython 代码生成
  car/               竞赛小车积木（生成物，勿手改 modules/）
  ai/                AI 助手面板与积木目录
  vendor/            Blockly、CodeMirror
test/                自检 HTML + unit/ 单元测试，见 test/README.md
docs/                设计与流程文档，见 docs/README.md
vendor/runtime/      内置 Python / esptool（setup:toolchain 填充，git 忽略）
```

Arduino 路径下：`blocks/` 管外观，`generators/` 管代码；小车路径见 [docs/car-blocks.md](docs/car-blocks.md)。分层见 [docs/architecture.md](docs/architecture.md)、[docs/小车与固件平台架构.md](docs/小车与固件平台架构.md)。

## 常用命令

| 命令 | 作用 |
|---|---|
| `npm start` | 启动桌面端 |
| `npm run gen:boards` | 改过 `boards/*.json` 后必须执行 |
| `npm run pack:web` | 生成可部署的静态站点到 `dist/` |
| `npm run serve:web` | 本地按线上结构预览 `dist/` |
| `npm run deploy:demo` | 打包 → 压缩 → 发布到在线体验站 |
| `npm run dist` | 打包 Windows 安装包 |

## 参与开发

先看 [CONTRIBUTING.md](CONTRIBUTING.md)：分支规则、提交规范、加积木的三条硬规矩、提交前自查清单。

具体的扩展做法（加积木、加板卡、加示例）见 [docs/extending.md](docs/extending.md)。改完怎么验证见 [docs/testing.md](docs/testing.md)。

## 已知限制

| 限制 | 说明 |
|---|---|
| 变量统一声明为 `float` | 不做类型推断，`int` 场景靠隐式转换也能跑，但不够精确 |
| 函数积木未接生成器 | Blockly 的 procedures 块暂未实现 C++ 翻译 |
| 仅 C++ 链路 | MicroPython 未接入 |
| MQTT 无自动重连 | 断线后需要用"MQTT 已连接？"自己判断重连 |
| 无仿真 | 必须接真板才能验证行为 |

## 文档

完整索引：[docs/README.md](docs/README.md)。

| 文档 | 内容 |
|---|---|
| [docs/小车与固件平台架构.md](docs/小车与固件平台架构.md) | **ESP32-S3 小车**、`firmware/`、MicroPython 快传 |
| [docs/car-blocks.md](docs/car-blocks.md) | 小车积木生成与目录约定 |
| [docs/product-mixly-aligned.md](docs/product-mixly-aligned.md) | **Mixly 对齐**单客户端功能表与顶栏设计 |
| [docs/client-redesign.md](docs/client-redesign.md) | **统一客户端**目标架构、板卡 runtime、与固件契约 |
| [docs/firmware-contract.md](docs/firmware-contract.md) | 固件伙伴与 IDE 对接模板 |
| [docs/architecture.md](docs/architecture.md) | 当前 v0.1 实现（C++/arduino-cli）分层与 IPC |
| [docs/extending.md](docs/extending.md) | 加积木、加板卡、加示例 |
| [docs/testing.md](docs/testing.md) | 自检顺序、测试页清单、当前基线 |
| [docs/deploy.md](docs/deploy.md) | 在线体验站的发布方式和托管路线 |
| [docs/ip-notes.md](docs/ip-notes.md) | 为什么不 fork Mixly、依赖许可清单 |

## 许可

自有代码 MIT，见 [LICENSE](LICENSE)。第三方组件遵循各自协议，详见 [docs/ip-notes.md](docs/ip-notes.md)。
