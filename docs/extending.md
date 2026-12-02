# 扩展指南

加积木、加板卡、加示例都在这。设计原理见 [architecture.md](architecture.md)，提交前自查见 [CONTRIBUTING.md](../CONTRIBUTING.md)。

---

## 加一个积木（3 步）

以"读取超声波测距"为例。

### ① 定义外观 —— `src/renderer/blocks/arduino.js`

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

这里只描述长什么样，不拼任何代码字符串。

### ② 定义生成 —— `src/renderer/generators/arduino.js`

```js
gen.forBlock['bf_ultrasonic'] = function (block) {
  return ['bf_ultrasonic(' + block.getFieldValue('TRIG') + ', ' +
          block.getFieldValue('ECHO') + ')', ATOMIC];
};
```

返回值是 `[代码文本, 优先级]`。第二个元素不能省——省了会导致括号错乱（`(1+2)*3` 生成 `1 + 2 * 3`，结果从 9 变 7）。

### ③ 放进工具箱 —— `src/renderer/toolbox.js`

在 `io.contents` 里加一行：

```js
{ kind: 'block', type: 'bf_ultrasonic' }
```

刷新页面即可使用。

---

## 需要额外头文件或辅助函数时

不要往主生成器里塞 `if (type === 'xxx')` 特判。用 `useInclude` / `useGlobal` 声明依赖，生成器会自动去重并插到文件头：

```js
gen.forBlock['bf_ultrasonic'] = function (block) {
  gen.useInclude('NewPing.h');                       // → #include <NewPing.h>
  gen.useGlobal('static int bf_lastDistance = 0;');  // → 全局声明
  return 'bf_lastDistance = bf_readDistance();\n';
};
```

`blocks/wifi.js` + `generators/arduino-wifi.js` 就是按这套方式新增的一整类积木，主生成器一行没改。

> 去重按**整串比较**。同一个积木要注入两段不同的全局代码，就分两次独立调 `useGlobal`，别拼成一个长字符串，否则会跟别处重复定义。

---

## 加一块新板卡（1 个 JSON）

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

然后：

```bash
npm run gen:boards
```

工具箱、引脚下拉、编译目标会自动跟着变，**不需要改任何代码**。

> 改完 `boards/*.json` 不跑 `gen:boards`，界面不会有任何变化。这是本项目最常见的"代码明明改了却没生效"。

---

## 加一个内置示例

改 `src/renderer/examples.js`，按现有的 JSON 结构加一项。示例用的是 Blockly 的 **JSON 序列化格式**，不是 XML。

> 别手工拼 XML：`<next>` 层级写错会**静默丢块**，页面不报错但代码少一段，测出来是假通过。

改完打开 `test/examples-test.html` 逐个载入验证。

---

## 加引脚类型 / 改引脚范围

`boards/*.json` 的 `pins` 字段是唯一来源。UI 上的引脚下拉是运行时按板卡动态生成的，不在积木定义里硬编码。
