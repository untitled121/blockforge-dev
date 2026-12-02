# 参与开发

欢迎加入。这份文档只讲**怎么改不坏事**，项目本身的结构看 [README](README.md)。

---

## 一、先把环境跑起来

```bash
git clone https://github.com/untitled121/blockforge.git
cd blockforge
npm install          # 装 Electron、Blockly 等依赖
npm start            # 起桌面端
```

只想改界面、不想反复等打包：

```bash
python -m http.server 8899
# 浏览器打开 http://127.0.0.1:8899/src/renderer/index.html
```

浏览器模式能拖积木、看生成代码、存工程，只是不能编译烧录（碰不到串口和本地编译器）。

烧录需要额外装 `arduino-cli` 和 ESP32 核心，见 README 第四节第 3 步。**不装也能开发**，只是状态栏会提示未就绪。

---

## 二、分支怎么用

| 分支 | 用途 | 谁能推 |
|---|---|---|
| `main` | 随时可运行的主线 | 通过 PR 合并，不直接推 |
| `feat/xxx` | 新功能 | 自己 |
| `fix/xxx` | 修 bug | 自己 |
| `docs/xxx` | 只改文档 | 自己 |

一次 PR 只做一件事。顺手重构、顺手改格式会让人没法审。

提交信息统一用这个前缀，方便回溯：

```
feat: 加超声波测距积木
fix: 切板卡后工具箱不刷新
docs: 补充 ESP8266 板卡配置说明
refactor: 生成器拆出依赖注入模块
test: 补 MQTT 断线场景用例
chore: 升级 Blockly 到 11.2.2
```

---

## 三、加积木的三条硬规矩

这是本项目最容易出错的地方，三条都必须做。（完整代码示例见 [`docs/extending.md`](docs/extending.md)）

### 1. `blocks/` 只管外观，`generators/` 只管代码

两边靠积木 `type` 字符串关联（例如 `bf_ultrasonic`）。**不要在 `blocks/` 里拼代码字符串，也不要在 `generators/` 里建字段。**

### 2. 需要头文件或辅助函数时，用 `useInclude` / `useGlobal`

```js
gen.forBlock['bf_ultrasonic'] = function (block) {
  gen.useInclude('NewPing.h');                       // → #include <NewPing.h>，自动去重
  gen.useGlobal('static int bf_lastDistance = 0;');  // → 全局声明，自动去重
  return 'bf_lastDistance = bf_readDistance();\n';
};
```

不要往主生成器里塞 `if (type === 'xxx')` 特判。`blocks/wifi.js` + `generators/arduino-wifi.js` 就是照这套加的一整类积木，主生成器一行没改。

> 去重是按**整串比较**的。同一个积木里要注入两段不同的全局代码，就分两次独立调 `useGlobal`，别拼成一个长字符串——否则会和别处重复。

### 3. 改完必须跑生成器，看字符不看感觉

```bash
npm run gen:boards                  # 只要动了 boards/*.json 就必须跑，否则 boards.js 不更新
python -m http.server 8899
#   http://127.0.0.1:8899/test/generator-cases.html   基础 6 例
#   http://127.0.0.1:8899/test/wifi-test.html         网络 3 例
#   http://127.0.0.1:8899/test/mqtt-test.html         MQTT 3 例
#   http://127.0.0.1:8899/test/examples-test.html     4 个内置示例
```

生成的 C++ 必须能过语法检查，不能只看"看起来对"：

```bash
g++ -std=gnu++17 -fsyntax-only -x c++ -include test/arduino-stub.h \
    -I test/stubs build/mqtt/mqtt_publish.ino
```

`test/stubs/` 下有 `WiFi.h`、`HTTPClient.h`、`PubSubClient.h` 的桩，不接硬件、不装 ESP32 核心也能验证语法。

> 完整的测试页清单和当前基线见 [`docs/testing.md`](docs/testing.md)。

---

## 四、加板卡（改动最小的一种贡献）

在 `boards/` 下新建一个 JSON，复制 `esp32-devkit.json` 改字段，然后 `npm run gen:boards`。

工具箱、引脚下拉、编译目标会自动跟着变，**不需要改任何代码**。加完记得：

- 用 `test/board-test.html` 验证切换板卡后引脚列表和工具箱类别确实联动了
- 在 README 的板卡支持列表里补一行

---

## 五、提交 PR 前自查

复制这份清单到 PR 描述里逐条打勾：

```
- [ ] 本地能跑起来（npm start 或浏览器模式）
- [ ] 改了 boards/*.json 的话，跑过 npm run gen:boards
- [ ] 改了积木或生成器的话，跑过对应的 test/ 页面，生成代码正确
- [ ] 新增的 C++ 生成结果过了 g++ -fsyntax-only
- [ ] 没有提交 node_modules/、dist/、*.zip
- [ ] 没有提交本地路径、密钥、Token
- [ ] 提交信息用了 feat/fix/docs 等前缀
```

---

## 六、几条不写在教科书里但很致命的坑

| 坑 | 后果 | 正确做法 |
|---|---|---|
| 改了 `boards/*.json` 没跑 `gen:boards` | 界面完全没变化，以为代码没生效 | 每次改板卡 JSON 后重新生成 |
| 测试页里手工写 XML 序列化 | `<next>` 层级写错会**静默丢块**，测出来是假通过 | 用 Blockly 的 JSON 序列化（`examples.js` 就是） |
| `src/renderer/index.html` 是 CRLF 换行 | 用 `replace('<body>\n')` 匹配会静默失败 | 字符串替换一律用正则，别依赖 `\n` |
| 生成器里用 `block.getFieldValue()` 取变量名 | Blockly v11 返回的是变量 ID，不是名字 | 变量类字段用 `getVariable()` 取 `.name` |
| 数字积木用了 `NONE` 优先级 | `(1+2)*3` 会生成 `1 + 2 * 3`，结果从 9 变 7 | 按运算类型传 `ADDITIVE` / `MULTIPLICATIVE` |

---

## 七、报问题怎么说才有用

只说"不能用了"没法查。带上这些：

1. 板卡型号（ESP32 DevKit V1 / Uno / 其他）
2. 复现步骤：从载入哪个示例开始、点了什么
3. 界面上出现的报错原文，或构建日志里最后 20 行
4. 如果是生成代码不对，把**生成的 C++** 贴出来

`test/` 下的 `layout-diag.html` 能打印各区域真实尺寸，界面错位时先跑它。
