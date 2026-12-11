# Mixly 技术实现说明：积木编程 · 手编代码 · 烧录上传

> 说明 Mixly（米思齐）如何实现 **拖拽式积木编程**、**手动编辑代码**、**烧录/上传** 三大能力。  
> 面向自研同类工具时对照阅读；版本差异以 Mixly 2/3/4 通用架构为主。

---

## 1. 一句话总览

Mixly 不是用一门语言从头写一个 IDE，而是 **在 Google Blockly 上叠板级配置**，用 **生成器把积木树变成文本代码**，再用 **宿主（桌面 NW.js 或浏览器）把代码交给外部烧录工具或页内烧录逻辑**，把程序送进开发板。

| 能力 | 核心技术 | 产物 |
|------|----------|------|
| 积木编程 | Blockly + 自定义块 + Generator | `.py` / `.ino` 等字符串 |
| 手编代码 | 内嵌代码编辑器 + 与积木区共享「当前程序」状态 | 用户可改的源码文本 |
| 烧录上传 | 桌面：子进程调工具链；在线：Web Serial + 页内协议 | 固件 bin 或脚本进板子 |

---

## 2. 总体架构

```
┌──────────────────────────────────────────────────────────────────┐
│                        用户界面（HTML + JS）                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │ 工具箱       │  │ Blockly 画布 │  │ 代码区 / 串口 / 日志       │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
└────────────────────────────┬─────────────────────────────────────┘
                             │
         ┌───────────────────┼───────────────────┐
         ▼                   ▼                   ▼
   boards.json          common/              上传按钮
   boards/<板型>/         main.js                 │
   块定义 + 生成器                              ▼
         │                   │         ┌───────────────┐
         └──── workspaceToCode ┘         │ 桌面 │ 在线   │
                        │                 └───┬───┬─────┘
                        ▼                     │   │
                   代码字符串                  │   │
                        │                     │   │
                        ▼                     ▼   ▼
              写临时文件或内存 buffer    pyTools   Web Serial
                        │              esptool     + JS esptool
                        │              mpremote    逻辑
                        └──────────────────┬───────────┘
                                           ▼
                                    USB 串口 → 芯片
```

**开源仓库对照（读代码时）：**

| 版本 | 仓库 | 备注 |
|------|------|------|
| Mixly 2.0 | [gitee.com/mixly2/mixly2.0_src](https://gitee.com/mixly2/mixly2.0_src) | 结构清晰，适合入门 |
| Mixly 3 | [gitee.com/bnu_mixly/mixly3](https://gitee.com/bnu_mixly/mixly3) | Webpack 工程化 |
| Mixly 4 | [gitee.com/bnu_mixly/mixly4](https://gitee.com/bnu_mixly/mixly4) | 含 `mixvm/` 仿真等 |

典型目录职责：

| 目录/文件 | 作用 |
|-----------|------|
| `boards/`、`boards.json` | 板型：工具箱、引脚、用哪套生成器、上传用哪条脚本 |
| `common/` | 编辑器公共逻辑、Blockly 加载、模式切换 |
| `index.html`、`main.js` | 应用入口、桌面壳事件 |
| `pyTools/` | **桌面烧录**：按板型调 Python/CLI |
| `usbcdc/` | 串口枚举、CDC、部分复位进下载模式 |
| `mixvm/`（4.x） | 浏览器硬件仿真，**不是**真机烧录实现本身 |

---

## 3. 功能一：拖拽式积木编程（生成代码）

### 3.1 用的是什么库

- **Google [Blockly](https://developers.google.com/blockly)**：拖拽、连接、工具箱、撤销重做、workspace 序列化。
- Mixly **不自研**积木引擎，只为每种板型 **注册块类型** 和 **注册 Generator**。

### 3.2 三块如何配合

1. **块定义（Block definition）**  
   每个积木一个 `type`（如 `controls_if`、板级 `mixgo_motor_forward`）。  
   定义外观：标题、输入槽（值块/语句槽）、上一块/下一块是否可连。

2. **生成器（Generator）**  
   为每个 `type` 注册函数：`(block) => string`。  
   从工作区顶层块向下遍历，按语言拼出源码（缩进、变量名、import 等）。  
   常见语言扩展名：`Blockly.Python`（MicroPython）、`Blockly.Arduino`（C++ sketch）等。

3. **板型包（Board profile）**  
   用户选板后动态加载：  
   - 工具箱 XML/JSON（显示哪些积木）  
   - 引脚常量、`#define` 或 `machine.Pin` 映射  
   - 默认入口块（如 `setup`/`loop` 或单文件 `main`）

### 3.3 何时生成代码

- 监听 Blockly workspace 的 **变更事件**（连接、改字段、删除块）。
- 调用类似 `Blockly.Python.workspaceToCode(workspace)`（具体名字随语言变体）。
- 将结果字符串 **推送到代码区**（并标记工程未保存）。

### 3.4 数据流（精确定义）

```
用户拖积木
  → Blockly 维护一棵树（块 + 连线 + 字段值）
  → 保存工程时：workspace 序列化为 XML/JSON（.mix 等）
  → 生成代码时：Generator 遍历树 → 单一文本 buffer
```

**要点**：生成是 **纯函数式** 的「树 → 字符串」，不涉及硬件；硬件差异全部 Encapsulate 在板型目录里。

---

## 4. 功能二：手动编辑代码

### 4.1 编辑器技术

- 内嵌 **文本编辑器组件**（常见 **ACE** 或同类），提供语法高亮、缩进、查找。
- 与 Blockly 共用 **同一份「当前程序」语义**：界面上可在「积木模式 / 代码模式」间切换。

### 4.2 积木与代码是否双向同步？

**主路径是单向：积木 → 代码。**

| 方向 | Mixly 类工具的典型行为 |
|------|-------------------------|
| 改积木 | 重新 `workspaceToCode`，**刷新代码区**（可能覆盖手改内容，取决于产品策略） |
| 改代码 | **一般不会**自动解析回 Blockly；手改后与积木图 **可能不一致** |
| 上传/烧录 | 以 **当前代码文本** 为准（可能来自生成，也可能含手改） |

原因：从任意源码 **反建** Blockly 图需要完整解析器，成本和错误率远高于生成。教学产品普遍采用 **「积木为主、代码为生成物 + 高级编辑」**。

### 4.3 自研时建议

- 第一版明确：**生成区可编辑，但不承诺代码→积木**。  
- 若再次从积木生成，应用 UI 提示「将覆盖手动修改」。  
- 工程文件仍建议 **单独保存积木 workspace**，避免只存代码后无法回到图形化。

---

## 5. 功能三：烧录与上传

烧录层 **不负责** 把积木变代码；输入是 **已经生成好的字符串（或工程路径）**。

### 5.1 两种宿主实现（同一产品，两条技术线）

#### A. 桌面版（MixSuite / NW.js 离线包）

**本质：JavaScript（Node）编排 + 外部可执行文件干活。**

```
用户点「上传」
  → 取当前代码字符串
  → 写入临时目录，例如 tmp/main.py 或 sketch 目录
  → main.js 用 child_process.spawn 启动：
        python pyTools/xxx_upload.py --port COM7 --file ...
        或 esptool / arduino-cli / mpremote（路径指向安装包内）
  → 读取 stdout/stderr，显示在「状态栏/控制台」
```

| 技术 | 作用 |
|------|------|
| **NW.js / Electron** | 本地文件系统、子进程、稳定串口权限 |
| **`pyTools/`** | 按板型封装：编译、选端口、调 esptool/mpremote |
| **`usbcdc/`** | 列举 COM 口、DTR/RTS 复位、进 bootloader |
| **安装包自带工具** | 用户 **不必单独安装** esptool；JS 调 **包内相对路径** |

**代码通常不作为命令行参数整段传入**，而是 **写文件后传路径**，避免长度限制与转义问题。

#### B. 在线版（浏览器，如 go.mixly.cn 完整编辑器）

**本质：Web Serial API + 页面内 JavaScript 实现（或移植）esptool 协议。**

```
用户点「连接 / 添加设备」
  → navigator.serial.requestPort() 选串口
用户点「初始化固件」或「上传」
  → 页内 JS 经 Web Serial 发同步/写 Flash/传文件指令
  → 日志滚动在网页控制台区域
```

| 技术 | 作用 |
|------|------|
| **[Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API)** | Chrome/Edge 下网页独占 USB 串口 |
| **HTTPS** | Web Serial 要求安全上下文 |
| **页内 esptool 逻辑** | 替代本机 `esptool.py` 子进程（固件写入） |
| **日常传 .py** | 仍经串口与板载 MicroPython REPL/文件协议（实现细节随板型封装） |

**前提**：电脑已装好 **USB 串口驱动**；浏览器 **不能代替驱动**。  
**注意**：部分板型（社区文档有例）**初始化固件仅离线版支持**；在线能力 **因板型/版本而异**。  
**MixVM 页面**（`/mixvm/`）侧重 **仿真**，与带「连接设备、上传」的完整在线编辑器要区分。

#### 可选扩展

- 部分板型支持 **蓝牙上传**（齐护实验盒等），在在线/离线中额外实现无线传输，非所有硬件通用。

### 5.2 两类目标硬件 → 两套「上传」含义

混用概念会导致误解，需分开：

| 路径 | 积木生成 | 点「上传」时电脑在做什么 | 写进板子的是什么 |
|------|----------|---------------------------|------------------|
| **MicroPython**（Mixgo / ESP32 等） | Python（`main.py`） | 多数时候 **传脚本文件** + 复位 | 文件系统里的 `.py`；**不是**每次把 Python 编译成新固件 |
| **Arduino** | C++（`.ino`） | **arduino-cli compile + upload** | 编译后的 **机器码 bin** 写入 Flash 程序区 |

**MicroPython 两层模型（与烧录文档一致）：**

1. **固件（少见操作）**：C 编写的 MicroPython 虚拟机 → `esptool write_flash` 烧入。  
2. **用户程序（日常）**：`main.py` → `mpremote` / ampy / 在线串口协议 **写到 Flash 文件系统** → 软复位后解释执行。

在线版「初始化固件」一般指 **①**；日常「上传」一般指 **②**。

### 5.3 桌面烧录典型命令链（概念示例，非 Mixly 原样）

MicroPython 日常上传（与你们小车文档一致）：

```bash
# 固件（少次）
esptool.py write_flash ... firmware.bin

# 脚本（每次）
mpremote connect COM7 cp main.py :main.py reset
```

Arduino：

```bash
arduino-cli compile ... && arduino-cli upload -p COM7 ...
```

Mixly 把这些 **藏在 pyTools 与板型配置里**，前端只发「板型 ID + 端口 + 当前代码」。

---

## 6. 三大功能如何串联（端到端）

```
┌─────────┐    workspaceToCode     ┌─────────┐    写文件 + spawn/     ┌─────────┐
│ Blockly │ ─────────────────────► │ 代码文本 │ ── Web Serial ─────► │  开发板  │
│  工作区  │ ◄── 不自动回灌 ──────── │ 编辑器   │                      │ MPY/AVR │
└─────────┘    （仅积木→代码）      └─────────┘                      └─────────┘
```

1. **积木**：`boards/<板型>/` 决定长什么样、生成什么语言。  
2. **手编**：改同一文本；上传前不再经过积木。  
3. **烧录**：桌面 = JS + `pyTools` + 自带 CLI；在线 = JS + Web Serial + 页内烧录。

---

## 7. 依赖与许可（Mixly README 常见表述）

Mixly 自身叠加在多种开源组件之上，例如：

- **Blockly**、**NW.js/Electron**、**Node.js**
- **Skulpt**（部分场景浏览器跑 Python）
- **Arduino / arduino-cli**、**esptool**、**MicroPython**、**ESP-IDF** 相关工具链

修改分发 Mixly 衍生版时，须遵守各上游协议，并保留 Mixly 名称与作者信息（详见各仓库 `LICENSE` / README）。

---

## 8. 自研对照清单（最小可行）

若要做「类 Mixly」三件套，可按层拆任务：

| 序号 | 模块 | 建议技术 | 不必第一版就做 |
|------|------|----------|----------------|
| 1 | 积木 UI | Blockly + 板型 toolbox | 代码→积木回灌 |
| 2 | 生成 | 自研 Generator 调板级 API | 多语言同时支持 |
| 3 | 手编 | ACE/Monaco，单向同步策略 | 与积木实时双向 |
| 4 | 烧录（桌面） | Electron/NW + 写文件 + mpremote/esptool | — |
| 5 | 烧录（Web） | Web Serial + 页内 esptool | 与桌面两套满血并行 |
| 6 | 分发 | 安装包内置 Python/CLI | 让用户自己 pip install |

**与本仓库 BlockForge 的关系**：BlockForge 采用相同分层（Blockly + Generator + Electron + 外部 arduino-cli），见 [architecture.md](./architecture.md)；Mixly 在 MicroPython 板型上使用 **mpremote/esptool** 而非 arduino-cli，但 **「宿主调外部工具」模式一致**。

---

## 9. 延伸阅读

- Blockly 官方：[https://developers.google.com/blockly](https://developers.google.com/blockly)
- Mixly 官网：[http://mixly.org](http://mixly.org) / 社区 [https://mixly.cn](https://mixly.cn)
- Web Serial 与 ESP 在线烧录：需 Chromium 系浏览器 + HTTPS 页面

---

*文档版本：2026-03；基于 Mixly 2/3/4 公开源码与社区文档整理，具体板型行为以当时软件版本为准。*