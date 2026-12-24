# 自检与测试

改完积木或生成器后按这个顺序验证。**不要靠肉眼看"大概对"**——生成的是 C++，肉眼很难发现括号和优先级错误。

---

## 三步验证

```bash
# 0) 无界面单元测试（code-sync、AI 解析/清洗）
npm run test:sync
node test/unit/ai-parse.test.mjs
node test/unit/ai-sanitize.test.mjs

# 1) 板卡 JSON 汇总（动了 boards/ 下的文件必须执行）
npm run gen:boards

# 2) 生成器用例：起本地服务，逐个打开对照生成结果
python -m http.server 8899
#    http://127.0.0.1:8899/test/generator-cases.html   基础 6 例
#    http://127.0.0.1:8899/test/wifi-test.html         网络 3 例
#    http://127.0.0.1:8899/test/mqtt-test.html         MQTT 3 例
#    http://127.0.0.1:8899/test/examples-test.html     4 个内置示例

# 3) 桌面端冒烟测试：自动启动 Electron，检查 bridge / 渲染 / 代码生成并截图
npx electron test/smoke-app
```

第 2 步生成的 C++ 要能过语法检查，这条不能省：

```bash
g++ -std=gnu++17 -fsyntax-only -x c++ -include test/arduino-stub.h \
    -I test/stubs build/mqtt/mqtt_publish.ino
```

`test/stubs/` 下有 `WiFi.h`、`HTTPClient.h`、`PubSubClient.h` 的编译桩，不接硬件、不装 ESP32 核心也能验证。

---

## 测试页清单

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
| `stubs/*.h` | 网络与 MQTT 的编译桩，离线下也能验证 |

---

## 当前基线

已知全部通过的用例（改动后如果这两条挂了，说明是回归）：

- **12 个积木组合用例**（6 基础 / 3 网络 / 3 MQTT）+ **4 个内置示例** = 16 段生成代码，全部通过 `g++ -fsyntax-only`
- **桌面端冒烟**：bridge 7 个方法可用、工具箱 10 类渲染、默认生成 18–19 行代码
- **子路径部署**：干净 clone 后放在 `/xxx/` 子路径下不白屏（无绝对路径引用）
