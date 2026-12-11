# BlockForge 产品优化（对齐 Mixly 4 体验 · 单客户端闭环）

> 目标：**用户只装 BlockForge**，完成 Mixly 在线版 [go.mixly.cn](https://go.mixly.cn/mixvm/index.html?board=sant_design) 同类核心流程；  
> 底层用伙伴 **GuJian** 固件 + SDK，不做 Mixly fork。

---

## 1. Mixly 4 用户提供什么 → 我们怎么对应

| Mixly 4 用户感知 | 典型操作 | BlockForge 对应 | 实现来源 |
|------------------|----------|-----------------|----------|
| 选板 / 选设备 | 板型下拉、`sant_design` | **板卡：ESP32-S3 竞赛小车** | `boards/esp32s3-car.json` |
| 拖积木编程 | 工具箱 + 画布 | Blockly + 小车 SDK 积木（迭代） | `blocks/` + `generators/` |
| 看 / 改代码 | 代码页可编辑 | **右侧 Python 编辑器**（上传以此为准） | `app.js` + `textarea` |
| 连接设备 | 选串口 | **端口下拉 + 刷新** | `serial:list` |
| **初始化固件** | 首次烧 MPY | **设备 → 初始化固件** | `GuJian/flash_auto.py` |
| **上传 / 运行** | 传程序到板子 | **上传**（主按钮） | `mpremote` → `:main.py` |
| 串口输出 | 监视器 | **串口监视器** Tab | `serialport` |
| 仿真 MixVM | 浏览器里跑 | **二期**（可选 Web 或简化预览） | 暂不实现 |
| MIXIO 物联网 | 扩展菜单 | **三期 / 不做** | — |
| 保存工程 | 文件 | **.bfproj** | 已有 |

**差异化（故意保留）**：

- 我们 **桌面一体**：固件脚本、驱动包、IDE 同仓 `GuJian/` + BlockForge，无需用户找 bat。  
- 小车默认 **快传 Python**，不是 C 编译（Arduino 板藏在「其他板卡」）。

---

## 2. 信息架构（顶栏 · 像 Mixly）

```text
[BlockForge]  板卡 ▼  端口 ▼ ⟳   示例 ▼
              新建  打开  保存  |  初始化固件  同步驱动  |  上传
```

| 按钮 | 频率 | 行为 |
|------|------|------|
| **上传** | 每天 | 关串口 → 写 `main.py` → `reset` |
| **初始化固件** | 新板/救砖 | 烧 `firmware_*.bin` + 预装 `drivers/` |
| **同步驱动** | 伙伴发新 SDK | 仅 `upload_drivers.py` |
| ~~编译~~ | Arduino 板才显示 | `runtime=arduino` 时显示 |

侧栏 Tab：**Python 代码** | 串口监视器 | 日志（上传/固件输出）

---

## 3. 用户唯一路径（与 Mixly「只用一个工具」一致）

```mermaid
flowchart LR
  A[安装 BlockForge] --> B{新板?}
  B -->|是| C[插 UART 口 → 初始化固件]
  B -->|否| D[拖积木 / 改代码]
  C --> D
  D --> E[选端口 → 上传]
  E --> F[串口看运行]
  G[伙伴更新 SDK] -.-> H[同步驱动]
  H --> D
```

**用户不需要**：单独打开 GuJian 文件夹、Thonny、Mixly、自己 pip（首版可提示装 `mpremote`；后续可内置便携 Python）。

---

## 4. 生成代码约定（对齐伙伴 SDK）

默认头（`profiles/car-motor-v1.json`）：

```python
from yugege_robot import YugegeRobot
robot = YugegeRobot()
# 积木展开为 robot.* 调用
```

引脚展示与 preflight 对齐 **`GuJian/drivers/config.py`**，不重复造轮子。

---

## 5. 阶段交付

| 阶段 | 内容 |
|------|------|
| **P0（当前迭代）** | 顶栏三按钮、MPY 上传路由、可编辑 Python、GuJian 脚本 IPC、默认小车板 |
| **P1** | 小车积木 ↔ `chassis.Robot` API、profile preflight、`.bfproj` 存 code |
| **P2** | 内置示例、固件版本检测 warn、打包安装器 |
| **P3** | 简化仿真或链 MixVM 思路（非必须） |

---

## 6. 相关文档

- [client-redesign.md](./client-redesign.md) — 技术分层  
- [firmware-contract.md](./firmware-contract.md) — 与固件伙伴契约  
- [../GuJian/固件说明.md](../GuJian/固件说明.md) — bin / 双 USB / PCNT  