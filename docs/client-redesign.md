# BlockForge 客户端重新设计（统一桌面端）

> 基于前期与 Mixly 对照的讨论、伙伴现有 **blockforge-dev** 实现、以及 **BrickPy** 原型，  
> 将两条线合并为 **一个 Electron 客户端**，主场景为 **ESP32-S3 小车 + MicroPython 快传**，  
> 与 **另一位伙伴负责的固件/板载库** 通过契约对接。

---

## 1. 对话结论速览（设计依据）

| 结论 | 对客户端的含义 |
|------|----------------|
| Mixly 思路：Blockly + 板型包 + 外部工具烧录 | 保留伙伴已实现的分层与 `boards/*.json` |
| 目标不是 C 每次编译，而是 **MPY 固件一次 + 日常传 `.py`** | **默认运行时 = MicroPython**，不是 arduino-cli |
| 板载是 **解释器固件 + 脚本**，可理解为 VM | IDE **不实现固件**，只上传 `main.py`（及契约允许的文件） |
| 积木与代码 **建议单向**；手改后以编辑器为准 | 工程需同时存 **workspace + 代码文本 + dirty 标记** |
| 选板不同 → 工具箱/生成器/上传管道不同 | 板卡 JSON 增加 **`runtime`** 字段路由行为 |
| 固件由另一伙伴维护 | **`firmwareProfile` + API 契约**，不拷 Mixly 源码 |

伙伴当前 **blockforge-dev v0.1** 已做好、可直接继承：

- Electron + `preload` 白名单 IPC  
- Blockly + 自研 Generator + 自遍历语句链  
- 板卡纯 JSON、`preflight`、`.bfproj`、串口与上传前关串口  
- **但**：仅 **C++/arduino-cli** 链路，代码区只读，**不符合**小车快迭代目标  

**BrickPy** 原型（`K:\32\32tools\brickpy`）已验证：

- MicroPython 生成器、**可编辑代码区**、`mpremote` 上传  

重新设计 = **以 blockforge-dev 为壳，迁入 BrickPy 能力，Arduino 降为可选/二期**。

---

## 2. 产品定义：一个客户端

**名称（建议）**：继续 **BlockForge 积木工坊**（伙伴仓库与品牌已存在）；副标题强调「MicroPython 快传」。

**一句话**：拖积木或手写 Python → 一键上传 `main.py` → 板子固件解释执行；固件与 `motor/config` 由伙伴交付。

**不做进 v1 客户端**：MixVM 级仿真、Web 在线烧录、Mixly 双向代码↔积木。

**用户角色**：

| 角色 | 使用客户端做什么 |
|------|------------------|
| 学生/队员 | 拖积木、改代码、上传、串口看 log |
| 你（IDE） | 维护积木、生成器、板卡 JSON、上传 UX |
| 固件伙伴 | 交付 bin + 板载 `motor.py`/`config.py` + API 文档 |

---

## 3. 总体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                     BlockForge Client (Electron)                 │
├─────────────────────────────────────────────────────────────────┤
│ Renderer  src/renderer/                                          │
│   Blockly 画布 │ 可编辑 Python │ 串口 │ 上传/固件日志              │
│   blocks/  generators/ （按 runtime 加载 micropython | arduino）   │
│   app.js：编排、preflight、工程、代码 dirty 逻辑                   │
├─────────────────────────────────────────────────────────────────┤
│ Preload   bridge.* 白名单                                        │
├─────────────────────────────────────────────────────────────────┤
│ Main      src/main/                                              │
│   project I/O  │  serial.js                                      │
│   transport/   ← 按 board.runtime 分发                            │
│     micropython.js  (mpremote)   ← 默认                          │
│     arduino-cli.js (compile+upload) ← 保留，非默认                 │
│   firmware/    可选：调用伙伴提供的 esptool 脚本（初始化固件）      │
├─────────────────────────────────────────────────────────────────┤
│ Data      boards/*.json  profiles/*.json（固件契约引用）          │
└─────────────────────────────────────────────────────────────────┘
          │ mpremote / esptool              │ USB
          ▼                                 ▼
   伙伴交付：MPY 固件 + 板载库              ESP32-S3 小车
```

**铁律（继承伙伴代码）**：

- 渲染层不直接 `require('electron')`，保留 **浏览器可调试**（`python -m http.server`）。  
- 上传/刷固件前 **先 `serial.close()`**。  
- 生成器不依赖 Blockly 内部 `scrub_` 脆弱路径。

---

## 4. 板卡模型（扩展 `boards/*.json`）

在伙伴现有字段上增加 **运行时与固件契约**：

```json
{
  "id": "esp32s3-car",
  "name": "ESP32-S3 竞赛小车",
  "runtime": "micropython",
  "firmwareProfile": "car-motor-v1",
  "language": "python",
  "pins": { "digital": ["2", "4", "…"] },
  "pinLabel": "GPIO",
  "features": ["motor", "encoder"],
  "categories": ["setup", "motor", "control", "logic", "math", "text"],
  "upload": {
    "entry": "main.py",
    "syncBoardLibs": false
  }
}
```

| 字段 | 含义 |
|------|------|
| `runtime` | `micropython` \| `arduino` → 主进程选哪条 transport |
| `firmwareProfile` | 指向 `profiles/car-motor-v1.json`（API、最低固件版本） |
| `upload.entry` | 上传文件名，默认 `main.py` |
| `upload.syncBoardLibs` | `false` = **模式 A**（只传用户脚本）；`true` = 开发期同步 `lib/` |

Arduino 板（如现有 `uno`、`esp32-devkit`）保持 `runtime: "arduino"` + `fqbn`，工具箱可继续含 WiFi/MQTT。

---

## 5. 三条用户链路（客户端内）

### 5.1 积木 → 代码

- 与 Mixly 相同：**Blockly + 板型 blocks + Generator**。  
- **MicroPython**：`setup` 帽子 + `while True` loop（或伙伴约定结构），生成器调用 **`profiles` 里声明的 API**（如 `motor.forward(ch, speed)`），避免满屏裸 `Pin`。  
- **切换板卡**：`updateToolbox(board)` + `refreshPinFields()`（伙伴已实现）。  
- **切换 runtime**：动态加载 `generators/micropython.js` 或 `generators/arduino.js`（同一 workspace 跨 runtime 切换应提示「可能不兼容」）。

### 5.2 手编代码

- 右侧 **可编辑** 编辑器（`textarea` → 后期可换 CodeMirror 6）。  
- 状态机：

```text
blocks变更 且 非 codeDirty → 刷新编辑器
codeDirty → 积木变更不覆盖编辑器（或提示）
上传 / 保存 → 以编辑器内容为准
```

- **`.bfproj` v2** 扩展：

```json
{
  "format": "blockforge-project",
  "version": 2,
  "board": "esp32s3-car",
  "workspace": { },
  "code": {
    "language": "micropython",
    "text": "…",
    "dirty": false,
    "source": "blocks"
  },
  "savedAt": "…"
}
```

### 5.3 上传（快传）与固件

| 操作 | 频率 | 实现 |
|------|------|------|
| **上传程序** | 每次改逻辑 | `mpremote connect PORT cp tmp :main.py` + `reset` |
| **初始化固件** | 极少 | 主进程执行伙伴提供的 `firmware/flash.ps1` 或文档中的 esptool 参数；**UI 单独按钮 + 强确认** |
| **同步板载库** | 仅开发 | 可选菜单，`syncBoardLibs` 时按清单 `cp motor.py` 等 |

**不采用**：日常上传走 arduino-cli（小车板默认关闭）。

---

## 6. 与固件伙伴的契约（`profiles/`）

单独维护 **`docs/firmware-contract.md`**（伙伴填、你读）。客户端只依赖 profile JSON，例如：

```json
{
  "id": "car-motor-v1",
  "minFirmwareVersion": "1.0.0",
  "onDeviceModules": ["config", "motor"],
  "entryFile": "main.py",
  "generator": {
    "headerLines": [
      "# 依赖板载库，勿重复上传 motor.py",
      "import config",
      "import motor"
    ],
    "initCalls": ["motor.init()"]
  },
  "apis": [
    {
      "name": "motor.forward",
      "block": "bf_car_motor_forward",
      "params": ["channel", "speed"]
    }
  ]
}
```

- **伙伴改库内部**：只要 `apis` 不变，你无需发版。  
- **伙伴改 API**：升 profile 版本，preflight 提示「固件过旧」。  
- **引脚**：优先 **`config.py` 导出一份 `pins` 合并进 board JSON**（单一真相源）。

---

## 7. IPC 重新划分（在伙伴现有 8 通道上扩展）

| 通道 | 用途 |
|------|------|
| `project:save` / `open` | 支持 v2 工程（含 code） |
| `transport:detect` | 返回 `{ mpremote, arduino-cli }` 检测结果 |
| `transport:run` | `{ runtime, code, port, boardId, upload: true }` |
| `firmware:flash` | `{ profileId, port }` 调伙伴脚本（可选 v1.1） |
| `serial:*` | 不变 |
| `build:log` / `transport:log` | 统一日志流 |

`transport:run` 内部分发：

```js
if (runtime === 'micropython') return mpremote.upload(...);
if (runtime === 'arduino') return arduinoCli.run(...);
```

---

## 8. 目录规划（合并后单仓库）

以 **`blockforge-dev` 为唯一客户端仓库**；`brickpy` 在合并完成后归档删除或只读参考。

```
blockforge-dev/
  boards/           # 含 esp32s3-car.json + 现有 uno/esp32-devkit
  profiles/         # 固件契约 JSON（NEW）
  firmware/         # 伙伴提供的 README + 刷写脚本占位（NEW，不含 bin 亦可）
  src/main/
    main.js
    preload.js
    serial.js
    transport/
      micropython.js   # 自 brickpy/upload.js 迁入
      arduino-cli.js   # 现有
    firmware-flash.js  # 二期
  src/renderer/
    app.js             # 合并 dirty 代码、transport 路由
    blocks/
      arduino.js       # 现有
      micropython.js   # 小车 + 通用 GPIO
      car-motor.js     # 按 profile 生成的块（二期）
    generators/
      arduino.js       # 现有
      micropython.js   # 自 brickpy 迁入并接 profile header
  docs/
    client-redesign.md # 本文
    firmware-contract.md
    mixly-implementation.md  # 参考，非实现来源
```

---

## 9. 实施阶段（建议排期）

| 阶段 | 目标 | 产出 |
|------|------|------|
| **P0** | 单客户端能 MPY 快传 | 迁入 mpremote、可编辑代码、板卡 `runtime`、默认 `esp32s3-car` |
| **P1** | 对接伙伴固件 | `profiles/car-motor-v1`、生成器 header、`motor.*` 积木最小集 |
| **P2** | 工程与质量 | `.bfproj` v2、preflight 读 profile、固件版本 warn |
| **P3** | 保留 Arduino 教学板 | 同一客户端切 `uno` 仍走 arduino-cli（可选隐藏菜单） |
| **P4** | 发布 | electron-builder、文档：固件一次 + 日常上传、mpremote 安装说明 |

**P0 内不做**：Web 烧录、仿真、自动从代码反砌积木。

---

## 10. 与 Mixly / 两套旧原型关系

| 来源 | 重新设计后 |
|------|------------|
| Mixly | 仅 **架构参考**（见 `mixly-implementation.md`），不引入代码 |
| blockforge-dev | **客户端主干的代码与资产** |
| brickpy | **迁入** MPY 生成/编辑/upload，仓库合并后停用 |

---

## 11. 验收标准（客户端 v1）

1. 选板 **ESP32-S3 小车**，拖积木生成 `import motor` 等符合 profile 的 `main.py`。  
2. 手改 Python 后上传，板子行为与编辑器一致。  
3. 单次上传 **&lt; 10s** 量级（视串口与脚本大小），**无 C 编译**。  
4. 串口监视器与上传互斥，日志可见 mpremote 输出。  
5. 伙伴仅更新板载 `motor.py`、不改 API 时，客户端 **无需改代码**即可继续上传 `main.py`。

---

*文档版本：2026-12-05 · 与团队固件契约同步后更新 `profiles/` 实例。*