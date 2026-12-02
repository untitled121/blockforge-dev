# BlockForge 积木工坊

**在线体验：<https://untitled121.github.io/bf-demo/>**（浏览器里拖积木、看生成的代码，无需安装）

> **参与开发先看 [CONTRIBUTING.md](CONTRIBUTING.md)** —— 分支规则、提交规范、加积木的三条硬规矩、提交前自查清单，以及几个会让人白干半天的坑。
>
> 在线体验站单独托管（只放压缩后的构建产物，仓库 [bf-demo](https://github.com/untitled121/bf-demo)），与源码仓库分开，互不影响。

一个**从零自研**的图形化嵌入式编程工具（类似 Mixly / Mind+ 的定位），面向 ESP32 / ESP8266 / Arduino 的积木式编程与真机烧录。

> 目标：拖积木 → 实时看到 Arduino C++ 代码 → 一键编译上传 → 串口看数据。

---

## 一、关于知识产权（先看这段）

本项目**不是** Mixly 的分支或改造，代码全部新写。原因是 Mixly 的授权条款不允许：

```
任何使用本代码的用户和组织在修改后必须保留 Mixly 这一软件名称及作者信息，
但可以使用 Mixly4XXX 这样的名字
```

这不是 MIT / GPL 之类的标准开源协议，而是自定义附加条款。**只要用了它的代码，就必须继续叫 Mixly**，无法改成自己的产品名，也无法主张独立知识产权。

所以本项目采取的策略是：

| 做法 | 是否合法/可行 |
|---|---|
| Fork Mixly 改个名 | ❌ 违反其授权条款 |
| 抄它的代码片段 | ❌ 侵犯著作权 |
| 参考它的**架构思想**（分层、声明式板卡、生成器注册表） | ✅ 思想不受著作权保护 |
| 使用它同样使用的开源库（Blockly 等） | ✅ 各自遵守各自协议 |

依赖许可清单：

| 组件 | 协议 | 说明 |
|---|---|---|
| Google Blockly | Apache-2.0 | 可闭源商用，保留 NOTICE 即可 |
| Electron | MIT | 自由使用 |
| serialport | MIT | 自由使用 |
| **arduino-cli** | **GPL-3.0** | 本项目以**独立进程**调用，不构成衍生作品；若随安装包一起分发，需同时提供其源码 |
| avr-gcc / xtensa 工具链 | GPL | 同上，建议不打包、由用户自行安装 |

> 结论：`src/` 下所有代码可以作为你的自主产权作品。唯一需要留意的是**不要把 arduino-cli 打进安装包**，否则要履行 GPL 义务（公开其源码）。

---

## 二、技术选型

| 层 | 选择 | 为什么 |
|---|---|---|
| 桌面外壳 | **Electron** | 全 JS 一门语言到底；与 Mixly 同构，卡住时能对照排查；串口/子进程生态成熟 |
| 积木引擎 | **Blockly**（Apache-2.0） | 拖拽、碰撞、渲染、缩放这些是 6–12 个月的工作量，且一定做得不如 Google |
| 界面 | **原生 HTML/CSS**，零构建 | 整个界面 3 个区块，上框架只会增加负债；改完刷新即见效 |
| 代码生成 | 自研 Generator（`src/renderer/generators/`） | 这是核心资产，必须自己控制 |
| 编译烧录 | 外部 **arduino-cli** | 换芯片只换 core，程序不用改；避免几百 MB 工具链进安装包 |
| 串口 | **serialport** | Node 侧成熟方案，可直接推流到界面 |

**明确没做的技术选择**（避免走弯路）：
- ❌ 不用 Tauri：Rust 门槛 + 串口/FFI 生态弱，一个人维护成本翻倍
- ❌ 不用 React/Vue：界面太简单，框架是纯负担
- ❌ 不自研拖拽引擎：这是无底洞

---

## 三、现在能做什么（已实测通过）

- ✅ 10 类积木、28 个自研硬件积木 + Blockly 内置逻辑/循环/数学/文本/变量
- ✅ 拖积木实时生成 **可直接编译的 Arduino C++**
- ✅ **ESP32 DevKit V1 / Arduino Uno** 双板卡切换，引脚下拉自动联动
- ✅ **ESP32 网络积木**：WiFi 连接、IP、信号强度、HTTP 读取 / 上报 / 状态码
- ✅ **MQTT 积木**：连接服务器、发布、订阅、维持在线、读取收到的主题/内容
- ✅ **4 个内置示例**（顶栏"示例"下拉一键载入）：LED 闪烁、串口绘图、WiFi 上报、MQTT 上报
- ✅ **编译前检查**：板卡能力、引脚冲突、未注册积木、缺帽子块、缺连接，致命项直接拦住编译
- ✅ 板卡能力提示：切到 Uno 时若画布上还有网络积木，右上角立刻标出"不支持网络"
- ✅ 工程保存 / 打开 / 自动恢复（`.bfproj`，JSON 格式）
- ✅ 调用 arduino-cli 编译 / 上传，日志流式输出到界面
- ✅ 串口监视器（收发、波特率、自动滚动）
- ✅ 浏览器降级模式：不装 Electron 也能打开调试界面

生成代码实测：12 个积木组合用例（6 基础 / 3 网络 / 3 MQTT）+ 4 个内置示例，
共 16 段生成代码，全部通过 `g++ -fsyntax-only` 语法检查：

```cpp
void setup() {
  pinMode(2, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  digitalWrite(2, HIGH);
  delay(500);
  digitalWrite(2, LOW);
  delay(500);
  Serial.println("blink");
}
```

网络积木生成效果（ESP32，自动带上 `#include` 与超时保护）：

```cpp
#include <WiFi.h>

static bool bf_wifiConnect(const String& ssid, const String& pass, unsigned long timeoutMs) {
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid.c_str(), pass.c_str());
  unsigned long t0 = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - t0 < timeoutMs) {
    delay(200);
  }
  return WiFi.status() == WL_CONNECTED;
}

void setup() {
  bf_wifiConnect("factory-ap", "sugar2026", 20000UL);
}

void loop() {
  Serial.println(WiFi.localIP().toString());
  Serial.println(WiFi.RSSI());
  delay(5000);
}
```

### 编译前检查会拦住什么

点"编译/上传"前先自查一遍，致命项直接中止，并把原因写进构建日志——
避免把 `WiFi.h: No such file or directory` 这种报错甩给用户：

| 检查 | 级别 | 触发条件 |
|---|---|---|
| 板卡能力不匹配 | 致命 | Uno 上用了 WiFi / MQTT / HTTP 积木 |
| 积木没有生成规则 | 致命 | 用到了未注册的积木类型（扩展包写错） |
| 引脚输入输出冲突 | 致命 | 同一引脚既设 OUTPUT 又设 INPUT |
| 缺 setup / loop | 提醒 | 只有其中一半，程序行为不符合预期 |
| 用网络但没连 WiFi | 提醒 | 有 WiFi/HTTP/MQTT 积木但没有"连接 WiFi" |
| MQTT 没进 loop | 提醒 | 订阅了主题却没有"维持在线"，收不到消息 |

---

## 四、快速开始

### 1. 直接看界面（最快，不需要装任何东西）

```bash
cd blockforge
python -m http.server 8899
# 浏览器打开 http://127.0.0.1:8899/src/renderer/index.html
```

浏览器模式可以拖积木、看代码、存工程，只是不能编译烧录。

### 2. 跑桌面端

```bash
cd blockforge
npm install
npm start
```

### 2.5 分享给别人试（在线体验版）

别人电脑上没装 Node 和 Electron，给他链接就行：

```bash
npm run pack:web      # 生成 dist/，把 src/renderer 拍平到站点根目录
npm run serve:web     # 本地按线上结构预演：http://127.0.0.1:8901
```

`dist/` 是纯静态目录，丢到任何静态托管（对象存储、GitHub Pages、Cloudflare Pages）都能直接跑。

要换成自己的域名（去掉平台子域），见 [`docs/deploy.md`](docs/deploy.md)：三条路都列了，含 GitHub Actions 自动发布配置。

**为什么不用内网穿透**：穿透的可靠性绑在你本机上，关机即断、IP 变动即断，遇上公司网络还经常打不通；而且把一台开发机暴露到公网本身是风险。静态站点没有这些问题。

在线体验版的能力边界（页面上也有提示条写明）：

| 能力 | 在线体验版 | 桌面端 |
|---|---|---|
| 拖积木、生成／复制代码 | ✅ | ✅ |
| 载入示例、工具链自检提示 | ✅ | ✅ |
| 编译、烧录、串口监视器 | ❌ 浏览器碰不到串口和本地编译器 | ✅ |

### 3. 装编译工具链（要烧录到真机才需要）

```bash
# 1) 安装 arduino-cli
#    https://arduino.github.io/arduino-cli/latest/installation/

# 2) 配置 ESP32 核心
arduino-cli config init
arduino-cli config add board_manager.additional_urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core update-index
arduino-cli core install esp32:esp32

# 3) 装好后重启软件，状态栏会显示 arduino-cli 版本号
```

### 4. 串口（可选）

`serialport` 是原生模块，需要按 Electron 的 ABI 重编译：

```bash
npm install serialport
npx electron-rebuild
```

没装也能用，只是串口功能会提示"模块未就绪"，不影响积木和代码生成。

---

## 五、目录结构

```
blockforge/
├── boards/                     板卡描述（声明式，加硬件只改这里）
│   ├── esp32-devkit.json       ESP32 DevKit V1
│   ├── uno.json                Arduino Uno
│   └── boards.js               由脚本自动汇总，勿手改
├── build/
│   └── gen-boards.js           板卡 JSON → boards.js
├── src/
│   ├── main/                   Electron 主进程
│   │   ├── main.js             窗口 / 菜单 / 文件 / IPC
│   │   ├── preload.js          安全桥（白名单 IPC）
│   │   ├── arduino-cli.js      编译上传封装
│   │   └── serial.js           串口封装
│   └── renderer/               界面层（可在浏览器独立运行）
│       ├── index.html
│       ├── styles.css
│       ├── app.js              主控：串起画布/生成器/链路
│       ├── blocks/
│       │   ├── arduino.js      硬件 IO / 时序 / 串口 / 数学积木
│       │   ├── wifi.js         网络积木（ESP32 专属类别）
│       │   └── mqtt.js         MQTT 积木（ESP32 专属类别）
│       ├── generators/
│       │   ├── arduino.js      代码生成核心（含 include/global 注入机制）
│       │   ├── arduino-wifi.js 网络积木的生成与依赖
│       │   └── arduino-mqtt.js MQTT 积木的生成与依赖
│       ├── examples.js         内置示例（JSON 序列化格式，加示例只改这里）
│       ├── toolbox.js          工具箱组装
│       └── vendor/             Blockly 等第三方资源
└── test/                       自检页面（生成器 / 网络 / MQTT / 示例 / 检查器 / 布局）
```

**关键分工**：`blocks/` 只管积木外观，`generators/` 只管代码文本。两者靠积木 `type` 字符串关联。这是 Blockly 生态的标准范式，也是本项目能持续扩展的原因。

---

## 六、扩展指南

### 加一个积木（3 步）

以"读取超声波测距"为例：

**① 定义外观** —— `src/renderer/blocks/arduino.js`

```js
defs.bf_ultrasonic = {
  init: function () {
    this.appendDummyInput()
      .appendField('超声波测距 触发')
      .appendField(makePinField('digital'), 'TRIG')
      .appendField('回响')
      .appendField(makePinField('digital'), 'ECHO');
    this.setOutput(true, 'Number');
    this.setColour(COLORS.io);
  }
};
```

**② 定义生成** —— `src/renderer/generators/arduino.js`

```js
gen.forBlock['bf_ultrasonic'] = function (block) {
  return ['bf_ultrasonic(' + block.getFieldValue('TRIG') + ', ' +
          block.getFieldValue('ECHO') + ')', ATOMIC];
};
```

**③ 放进工具箱** —— `src/renderer/toolbox.js` 的 `io.contents` 里加一行
`{ kind: 'block', type: 'bf_ultrasonic' }`。

刷新页面即可使用。

### 积木需要额外头文件或辅助函数时

不要往主生成器里塞特判。用 `useInclude` / `useGlobal` 声明依赖，生成器会自动去重并插到文件头：

```js
gen.forBlock['bf_ultrasonic'] = function (block) {
  gen.useInclude('NewPing.h');                       // → #include <NewPing.h>
  gen.useGlobal('static int bf_lastDistance = 0;');  // → 全局声明
  return 'bf_lastDistance = bf_readDistance();\n';
};
```

`blocks/wifi.js` + `generators/arduino-wifi.js` 就是按这套方式新增的一整类积木，
主生成器一行没改 —— 这就是"扩展包"该有的样子。

### 加一块新板卡（1 个 JSON）

在 `boards/` 下新建 `esp8266-nodemcu.json`，复制 `esp32-devkit.json` 改字段：

```json
{
  "id": "esp8266-nodemcu",
  "name": "NodeMCU ESP8266",
  "fqbn": "esp8266:esp8266:nodemcuv2",
  "core": "esp8266:esp8266",
  "pinLabel": "D",
  "pins": { "digital": ["1","2","3","4","5","12","13","14","15","16"], "analog": ["A0"] },
  "categories": ["setup","io","serial","control","logic","math","text","variables"]
}
```

然后 `npm run gen:boards`。工具箱、引脚下拉、编译目标会自动跟着变，**不需要改任何代码**。

---

## 七、自检与测试

改完积木或生成器后，按这个顺序验证，不要靠肉眼判断：

```bash
# 1) 板卡 JSON 汇总（改了 boards/ 下的文件必须执行）
npm run gen:boards

# 2) 生成器用例：打开浏览器看各用例的生成结果
python -m http.server 8899
#    http://127.0.0.1:8899/test/generator-cases.html   （基础，6 个用例）
#    http://127.0.0.1:8899/test/wifi-test.html         （网络，3 个用例）
#    http://127.0.0.1:8899/test/mqtt-test.html         （MQTT，3 个用例）
#    http://127.0.0.1:8899/test/examples-test.html     （4 个内置示例）

# 3) 桌面端冒烟测试：自动启动 Electron、检查 bridge/渲染/代码生成并截图
npx electron test/smoke-app
```

`test/` 下的诊断页：

| 文件 | 用途 |
|---|---|
| `generator-cases.html` | 6 个基础积木组合 → 生成代码对照 |
| `wifi-test.html` | 3 个网络用例：连接/打印、掉线重连+上报、GET 与 POST 共存 |
| `mqtt-test.html` | 3 个 MQTT 用例：上报、订阅、只用发布（验证依赖注入完整性） |
| `examples-test.html` | 把 4 个内置示例逐个载入并生成，防止示例 JSON 写错 |
| `preflight-test.html` | 6 条编译前检查规则（iframe 调用真实 `BF.preflight`） |
| `preflight-e2e.html` | 端到端：种一个"Uno + WiFi"工程，验证真被拦住 |
| `example-switch-e2e.html` | 端到端：操作真实下拉框，验证 4 个示例都能切换 |
| `board-test.html` | 切换板卡后引脚/工具箱是否联动 |
| `seed-uno-wifi.html` | 故意造出「Uno + WiFi 积木」，验证能力告警与工具箱同步 |
| `seed-example.html?id=mqtt-ph` | 把某个内置示例写成自动保存工程，便于截图演示 |
| `layout-diag.html` | 打印各区域真实盒子尺寸，排查布局问题 |
| `arduino-stub.h` | 配合 `g++ -fsyntax-only` 验证生成的 C++ 语法 |
| `stubs/WiFi.h`、`stubs/HTTPClient.h`、`stubs/PubSubClient.h` | 网络与 MQTT 的编译桩，离线下也能验证 |

语法验证示例：

```bash
g++ -std=gnu++17 -fsyntax-only -x c++ -include test/arduino-stub.h \
    -I test/stubs build/mqtt/mqtt_publish.ino
```

---

## 八、已知限制

| 限制 | 说明 | 后续 |
|---|---|---|
| 变量统一声明为 `float` | 不做类型推断，`int` 场景也能跑（隐式转换），但不够精确 | P4 可加类型注解 |
| 函数积木（自定义函数）未接生成器 | Blockly 的 procedures 块暂未实现 C++ 翻译 | 二期 |
| 仅 C++ 链路 | MicroPython（esptool + ampy）未接入 | 三期 |
| 未做 BLE / Web 服务器 / WebSocket | 目前只有 WiFi + HTTP + MQTT 三类网络能力 | 按需 |
| MQTT 无自动重连 | 断线后需要自己用"MQTT 已连接？"判断再连 | 可加一个"断线重连"积木 |
| 无仿真 | 必须接真板才能验证行为 | 可选 |

---

## 九、许可

- 本项目自有代码：**MIT**（见 `LICENSE`）
- 第三方组件遵循各自协议，见上文表格
- 名称 "BlockForge" 为本项目自有，与 Mixly 无隶属关系
