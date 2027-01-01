# 奇趣工坊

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
- AI 编程 Agent，支持解释画布、提出程序草稿并反馈预检诊断

## 下载桌面版

Windows x64 用户可从 [FightClaw 桌面版发布目录](https://github.com/chocochato0713/FightClaw/tree/main/releases/platform) 下载安装包。安装包内置 ESP32-S3 竞赛小车所需的 MicroPython 上传和烧录工具链。

## 本次更新

- AI Agent 支持代码片段上下文、小车问题诊断、工具调用、草稿预检与取消。模型支持流式响应时，回复逐段显示。
- AI 标签打开可调整宽度的积木、代码、聊天三栏。对话区区分用户消息、助手回复和工具活动。
- 内置 MicroPython WASM 与 3D 小车仿真，可在未接车时试跑并查看日志。
- Windows 安装包内置 Python、mpremote、esptool、pyserial 和 ESP32-S3 固件，发布文件统一存放在 FightClaw。

## 开发环境快速开始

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

## AI 编程 Agent

在右侧代码区可选中代码并点 **添加到 AI**，核对附加的文件名和行号后再发问。未选中时会附带整份代码。打开 **AI 助手**，点 **设置** 选择模型服务并配置 API Key。可以问「解释当前画布做了什么」，也可以让它「把等待改成两秒，保留其余积木」。

1. **记录项目快照。** 发送时，BlockForge 在本地记录当前板卡、画布和代码。首次请求把用户消息、近期对话和板卡摘要放进 `messages`，把可用工具的名称、说明和参数放进 `tools`。
2. **按需调用工具。** 模型可以请求读取画布、代码或积木文档。BlockForge 实际执行工具并把结果追加到 `messages`，再请模型决定继续查找、提交草稿或直接回答。
3. **校验并确认草稿。** 积木草稿先在独立 Blockly 工作区加载、生成代码并预检。发现错误时，Agent 可以根据诊断继续修正。你可以查看草稿代码，再决定是否应用。若板卡、画布或代码已经变化，需要按当前项目重新生成。

Agent 读取的项目内容会发给设置中的模型服务。预检检查积木加载、代码生成和编辑器规则，程序行为仍需要按需编译或实机验证。

开发者可从 [Agent 循环](src/renderer/ai/agent.js) 和 [AI 面板](src/renderer/ai/ai-panel.js) 开始阅读。[AI Agent 技术实现](docs/ai-agent.md) 包含消息格式、工具接口、Electron 与 Web 请求链路、取消机制及测试方法。

## 虚拟小车

代码区点 **虚拟运行**，即可在 **仿真** 页的 3D 场景试跑当前 MicroPython 代码。拖动场景可旋转视角，滚轮可缩放，点击「跟随」或「全景」可切换相机。没有程序时可点 **试跑示例**，观察双轮车直行、转向和停止。虚拟时间最多 30 秒，运行结束可展开日志。无需连接串口或安装设备固件。

当前支持双轮差速、麦轮平移与转向的理想运动，以及板载 RGB 和单颗 GPIO48 NeoPixel。定角仿真按正角右转处理。传感器与其他固件外设需用实车验证。运行失败时会自动显示日志及可定位的代码行。

仿真使用随项目提供的 MicroPython 1.27.0 WASM，在隔离 Worker 中执行，可随时停止。维护运行时资源时，从 npm 取得相同版本的 `@micropython/micropython-webassembly-pyscript` 并解包，再用 `node build/vendor-micropython.js <解包目录>` 生成本地资产。

## 目录结构

```
boards/              板卡描述（JSON）
blocks/              竞赛小车积木、生成器与 AI 积木资料
profiles/            能力档案（工具箱 / 运行时组合）
build/               发布构建：板卡汇总、Web 打包、压缩
scripts/             开发脚本（小车积木生成、工具链），见 scripts/README.md
firmware/            固件镜像、烧录/上传脚本、积木源（与 IDE 同仓），见 firmware/README.md
src/main/            Electron 主进程（窗口、串口、MicroPython 上传）
src/renderer/        界面（可用浏览器单独打开 index.html）
  blocks/            Arduino 系积木外观
  generators/        Arduino / MicroPython 代码生成
  ai/                AI 助手面板、Agent 循环、服务客户端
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
| MQTT 无自动重连 | 断线后需要用"MQTT 已连接？"自己判断重连 |
| 仿真覆盖差速、麦轮基础运动及板载灯 | 传感器与设备固件行为需要实车验证 |

## 文档

完整索引：[docs/README.md](docs/README.md)。

| 文档 | 内容 |
|---|---|
| [docs/小车与固件平台架构.md](docs/小车与固件平台架构.md) | **ESP32-S3 小车**、`firmware/`、MicroPython 快传 |
| [docs/car-blocks.md](docs/car-blocks.md) | 小车积木生成与目录约定 |
| [docs/ai-agent.md](docs/ai-agent.md) | Agent 循环、工具协议、草稿预检与测试 |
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
