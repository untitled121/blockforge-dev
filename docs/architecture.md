# BlockForge 架构说明

> 这份文档记录的是**为什么这么设计**，不是"有哪些文件"。改代码前先读它。  
> **ESP32-S3 竞赛小车**（`firmware/` 烧录与固件、`blocks/` 积木域）见 **[小车与固件平台架构.md](./小车与固件平台架构.md)**、**[car-blocks.md](./car-blocks.md)**。

---

## 〇、技术选型

| 层 | 选择 | 为什么 |
|---|---|---|
| 桌面外壳 | **Electron** | 全 JS 一门语言到底；与 Mixly 同构，卡住时能对照排查；串口/子进程生态成熟 |
| 积木引擎 | **Blockly**（Apache-2.0） | 拖拽、碰撞、渲染、缩放这些是 6–12 个月的工作量，且一定做得不如 Google |
| 界面 | **原生 HTML/CSS**，零构建 | 整个界面 3 个区块，上框架只会增加负债；改完刷新即见效 |
| 代码生成 | 自研 Generator（`src/renderer/generators/`） | 这是核心资产，必须自己控制 |
| 编译烧录 | 外部 **arduino-cli** | 换芯片只换 core，程序不用改；避免几百 MB 工具链进安装包 |
| 串口 | **serialport** | Node 侧成熟方案，可直接推流到界面 |

明确没做的选择（避免后来者反复提议）：

- 不用 Tauri：Rust 门槛 + 串口/FFI 生态弱，一个人维护成本翻倍
- 不用 React/Vue：界面太简单，框架是纯负担
- 不自研拖拽引擎：这是无底洞

---

## 一、分层

```
┌─────────────────────────────────────────────────────────┐
│ 外壳层  Electron Main (src/main/main.js)                 │
│ 窗口 / 菜单 / 文件对话框 / 单实例锁 / 生命周期            │
├─────────────────────────────────────────────────────────┤
│ 桥接层  preload.js + contextBridge                       │
│ 渲染进程零 Node 权限，只能调白名单里的 8 个方法           │
├─────────────────────────────────────────────────────────┤
│ 界面层  Renderer (src/renderer/)                         │
│ ┌──────────┬──────────────┬───────────────────────────┐ │
│ │ 工具箱    │ Blockly 画布  │ 代码预览 / 串口 / 构建日志 │ │
│ └──────────┴──────────────┴───────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│ 领域层  ← 你的核心资产                                    │
│ blocks/（积木长什么样）  generators/（变成什么代码）       │
│ boards/*.json（硬件差异）  .bfproj（工程格式）            │
├─────────────────────────────────────────────────────────┤
│ 工具链层                                                 │
│ arduino-cli.js（编译上传）  serial.js（串口）             │
└─────────────────────────────────────────────────────────┘
```

**一条铁律**：界面层不直接依赖 Electron。`app.js` 里所有 `bridge.xxx` 调用都有降级分支，因此 `http://127.0.0.1:8899/src/renderer/index.html` 能独立跑起来。这带来的好处是调试界面不需要每次重启 Electron，改完刷新就行。

---

## 二、数据流（单向）

```
用户拖积木
   ↓
Blockly 工作区（内存中的积木树）
   ↓  serialize()
.bfproj (JSON)  ←── 保存/打开/自动恢复
   ↓
generators/arduino.js  workspaceToCode()
   ↓
Arduino C++ 源码（字符串）
   ↓  IPC: build:run
arduino-cli compile → .bin/.hex
   ↓  arduino-cli upload
串口 → 设备运行
```

**为什么是单向**：不做反向解析（代码 → 积木）。双向同步是这类工具最大的复杂度来源，且错误处理极其麻烦。生成代码区设为只读，明确告诉用户"手改会被覆盖"。

---

## 三、关键设计决策（含踩过的坑）

### 1. 语句链遍历自己实现，不用 Blockly 的 `scrub_`

**坑**：重写 `workspaceToCode` 后，一条语句链只生成第一个积木，后面全丢。原因是 Blockly v11 的 `blockToCode` 依赖基类内部状态（`isInitialized`、`STATEMENT_PREFIX`），外部接管时很容易破坏。

**解法**：`generators/arduino.js` 里用 40 行自己走连接关系（`emit` / `statement` / `value`）。

**代价**：多写 40 行。**收益**：行为完全可预测，且不随 Blockly 升级失效。这是划算的交易——生成器是你最不该依赖别人内部实现的地方。

### 2. 表达式优先级必须显式传递

**坑**：`(1+2)*3` 生成成 `1 + 2 * 3`，结果从 9 变成 7，而且代码"看起来是对的"，极难发现。

**根因**：值块必须返回 `[代码, 优先级]` 元组，父块按自己的优先级决定要不要补括号。任何一层丢了这个元组，括号就全没了。

**解法**：
- 所有值块返回 `[code, order]`
- `value(block, name, order)` 里判断 `outer > order` 才加括号
- 二元运算的**右操作数**用 `order + 0.5`，保证 `a - (b - c)` 的左结合正确

### 3. 引脚下拉必须动态生成

**坑**：板卡不同，可用引脚完全不同（ESP32 有 GPIO32，Uno 只有 D2~D13）。

**解法**：不用 Blockly 的静态 JSON 积木定义，改用命令式 `init()`，在创建时读 `BF.currentBoard.pins`。切换板卡时遍历工作区，替换 `field.menuGenerator_` 并 `forceRerender()`。

**结果**：一套积木适配所有板卡，加硬件不改积木代码。

### 4. 变量名要做映射，不能直接用

**两个坑**：
- Blockly v11 的变量字段 `getValue()` 返回的是**变量 ID**（形如 `48k_pzy_wn_5lfmz2`），不是名字。必须走 `getVariable()` 或 `workspace.getVariableById()`。
- 中文变量名不能直接进 C++ 标识符。

**解法**：`rawVarName()` 拿真名，`varName()` 做映射——ASCII 名直接小写使用，中文名映射为 `v1`、`v2`，并在声明处保留注释。

### 5. 板卡描述用 JSON，不用代码

Mixly 用 `index.xml` 里塞一堆 `<script>` 标签来定义板卡，耦合很重。本项目改成纯数据：

```json
{ "pins": {...}, "fqbn": "...", "pinLabel": "GPIO", "categories": [...] }
```

加硬件 = 加一个 JSON + 跑一次 `npm run gen:boards`。**这是本项目与 Mixly 最大的架构差异，也是长期可维护性的来源。**

---

## 四、IPC 协议

渲染进程拿不到 Node，全部通过 `preload.js` 白名单：

| 通道 | 方向 | 入参 | 返回 |
|---|---|---|---|
| `project:save` | invoke | `(content, forceDialog)` | `{ok, path}` |
| `project:open` | invoke | — | `{ok, path, content}` |
| `toolchain:detect` | invoke | — | `{found, path, version}` |
| `build:run` | invoke | `{code, fqbn, port, upload}` | `{ok, output, error}` |
| `serial:list` | invoke | — | `[{path, label}]` |
| `serial:open` | invoke | `(path, baud)` | `{ok, error}` |
| `serial:close` | invoke | — | `{ok}` |
| `serial:write` | invoke | `(text)` | `{ok}` |
| `serial:data` | main→renderer | `string` | — |
| `build:log` | main→renderer | `string` | — |
| `menu:action` | main→renderer | `'new'\|'open'\|...` | — |

**注意**：上传前主进程会先 `serial.close()`，否则 arduino-cli 打不开被占用的端口。这个顺序不能反。

---

## 五、工程文件格式（`.bfproj`）

```json
{
  "format": "blockforge-project",
  "version": 1,
  "board": "esp32-devkit",
  "workspace": { "...": "Blockly serialization" },
  "savedAt": "2026-12-02T08:00:00.000Z"
}
```

用 Blockly 官方的 `serialization.workspaces.save/load`，不自己定义积木树格式——这样 Blockly 升级时格式兼容由官方保证。

同时每次编辑都会写一份到 `localStorage`（key: `blockforge.autosave.v1`），下次打开自动恢复。

---

## 六、编译链路细节

```js
// 1) 准备临时 sketch（arduino-cli 要求 .ino 与文件夹同名）
<tmp>/blockforge-build/BlockForgeSketch/BlockForgeSketch.ino

// 2) 编译到固定输出目录
arduino-cli compile --fqbn <fqbn> --output-dir <build> <sketchDir>

// 3) 用上一步的产物上传，避免重复编译
arduino-cli upload -p <port> --fqbn <fqbn> --input-dir <build> <sketchDir>
```

超时设置：编译 8 分钟（首次装 core 很慢）、上传 5 分钟。输出用 `spawn` 流式推给界面，用户能看到实时进度而不是干等。

---

## 七、扩展点汇总

| 想做的事 | 改哪里 |
|---|---|
| 加积木 | `blocks/arduino.js` + `generators/arduino.js` + `toolbox.js` |
| 加一整类积木（不改主生成器） | 新建 `blocks/xxx.js` + `generators/xxx.js`，用 `useInclude`/`useGlobal` 声明依赖，再在 `toolbox.js` 加类别 |
| 加内置示例 | `src/renderer/examples.js` 数组里加一项（JSON 序列化格式，不写 XML） |
| 加板卡 | `boards/*.json` + `npm run gen:boards` |
| 加新的目标语言（如 MicroPython） | 新建 `generators/micropython.js`，板卡 JSON 里加 `"language": "python"` |
| 换界面配色 | `styles.css` 顶部的 CSS 变量 |
| 加自定义编译参数 | `src/main/arduino-cli.js` 的 `compileArgs` |

---

## 八、依赖注入：为什么加积木不用动主生成器

新增的一类积木常常需要额外头文件和辅助函数（WiFi 要 `<WiFi.h>`，MQTT 要
`<PubSubClient.h>` 和一个回调）。最直觉的做法是往 `workspaceToCode` 里加
`if (有WiFi积木) 加 include`，但这样每加一类积木都要改核心，核心会越来越脏。

实际做法是反过来：**积木在生成时自己声明依赖**。

```js
gen.forBlock['bf_http_get'] = function (block) {
  gen.useInclude('WiFi.h');            // 需要什么头文件
  gen.useInclude('HTTPClient.h');
  gen.useGlobal(HELPER_HTTP_CODE);     // 需要什么全局量/辅助函数
  gen.useGlobal(HELPER_GET);
  return ['bf_httpGet(' + url + ')', ATOMIC];
};
```

`workspaceToCode` 在拼装文件头时统一去重输出，顺序固定为：

```
文件注释 → #include → 全局对象/辅助函数 → 全局变量 → setup() → loop()
```

两个必须注意的约束（都踩过）：

1. **去重是按整段字符串比较的**。如果把两段依赖拼成一个字符串注入，
   两处声明都会被当成不同内容而重复输出。GET 和 POST 同时使用时
   `bf_httpCode` 就被声明了两次，编译直接报重定义。所以要**分开注入**。
2. **同一段字符串内部要保持依赖顺序**。MQTT 的回调引用了 `bf_mqtt` 对象，
   对象声明必须在前，所以整个 MQTT 运行环境打包成一段注入，内部顺序就固定了。

---

## 九、编译前检查（preflight）

`app.js` 里的 `preflight(workspace, board)` 返回 `[{level, msg}]`：

- `level = 'error'` → 拦住编译（能力不匹配、未注册积木、引脚冲突）
- `level = 'warn'` → 只写日志（缺帽子块、缺 WiFi 连接、MQTT 没进 loop）

它被设计成**纯函数**：只依赖传入的 workspace 与 board，不读全局状态。
这样测试可以直接喂假的块对象（`{type, getFieldValue}`）来验证规则，
不需要真的跑起一整套界面。`BF.diagnose()` 是对当前画布的封装，供端到端测试调用。
