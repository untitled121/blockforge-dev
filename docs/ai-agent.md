# BlockForge AI Agent 技术实现文档

本文对应当前项目的 Electron 和 Web 共用 AI 对话实现。文中的源码路径均相对于 BlockForge 项目根目录。

## 1. 核心原理

每次模型请求都携带一组消息。模型可以直接给出文本，也可以返回一个结构化的工具调用，例如请求读取当前画布。工具调用包含工具名和参数，由 BlockForge 的 JavaScript 执行。应用把工具结果作为新消息交回模型，模型据此决定继续调用工具还是给出最终答复。一个用户回合因此可能包含多次模型请求。

这套实现可以分成三层。

| 层 | 职责 |
| --- | --- |
| 模型 | 理解任务、选择工具、根据工具结果调整草稿、解释处理结果 |
| Agent 运行时 | 拼装消息、调用模型、分发工具、回传结果、限制轮次、处理取消 |
| 编辑器 | 提供板卡和画布数据、校验草稿、显示诊断、处理用户确认与写入 |

运行时采用项目内的原生 JavaScript。LangChain 的模型与工具循环是设计参考，项目运行无需安装 LangChain。

## 2. 一次任务如何运行

~~~mermaid
flowchart TD
    U[用户发送消息] --> P[面板记录编辑器快照]
    P --> M[Agent 请求模型]
    M -->|普通文本| F[显示最终答复]
    M -->|工具调用| T[BlockForge 执行工具]
    T -->|工具结果加入消息| M
    T -->|产生程序草稿| V[显示草稿与诊断]
    V -->|用户确认且上下文一致| A[写入画布或代码编辑器]
~~~

### 2.1 入口与数据快照

`ai-panel.js` 的 `sendMessage()` 检查服务配置与忙碌状态，然后用 `BF.getEditorContext({ full: true })` 获取板卡、编程语言、同步模式、积木类型与数量、Blockly 序列化数据以及当前代码。快照主要留在本地，供本轮读取工具使用，也作为提交和应用草稿时的比对基准。

初次模型请求包含系统说明、板卡 ID、语言、近期对话和本轮用户消息。如果仍有和当前快照匹配的待应用草稿，面板也会把草稿交给本轮作为上下文。完整画布和代码通常由模型按需调用工具取得。

用户从代码区点 **添加到 AI** 时，选区（或整份代码）会作为单独的编辑器快照保留，附有文件名和可用行号。附件可展开和删除，仅在发送本轮消息时随用户消息交给模型。

首轮无草稿的特定板载 RGB 裸机请求还可能命中 `blocks/ai/bare-code.js` 的本地规则。命中且当前为 MicroPython 环境时，面板直接生成源码草稿，跳过远程模型请求。

点击编辑区的 **AI 助手** 标签，工作区展开为积木、代码、AI 对话三栏。拖动两条分隔线，或聚焦后按左右方向键调整相邻栏宽。按住 Shift 可加大调整步长。切换代码、串口和构建日志时，对话保留。默认 **自动** 模式由模型按意图选择问答、排查或草稿。**排查故障** 和 **问答解释** 是只读模式，工具列表和本地分发器均禁止生成草稿。**改程序** 用于明确提出修改请求。转向问题会优先用当前代码、预检以及驱动清单核对方向、角度、循环和停止逻辑，再根据实际现象追问。

发送前可勾选 **附带日志**。该选项逐轮生效，允许模型按需读取发送时的近期串口和构建输出，日志也包括最近一次虚拟运行报告，每类最多 4,000 个 JavaScript 字符串索引单位。预检、同步模式、手改标记及串口状态可用来辅助判断，诊断工具不会执行实机测试。

### 2.2 工具协议

原生模式下，客户端将工具的名称、描述和参数结构放进请求体的 `tools`。模型返回 `assistant.tool_calls` 后，Agent 先保留助手调用消息，再逐个执行工具。每个结果以 `role: "tool"` 返回，`tool_call_id` 对应该次调用 ID。这样一次回复中有多个工具调用时，模型也能把结果与原请求配对。

下面是省略了传输包装的三条消息。示例只展示消息结构，板卡和内容以运行时为准。

~~~json
[
  { "role": "user", "content": "当前画布是什么语言？" },
  {
    "role": "assistant",
    "content": null,
    "tool_calls": [{
      "id": "call_1",
      "type": "function",
      "function": {
        "name": "read_editor",
        "arguments": "{\"section\":\"overview\"}"
      }
    }]
  },
  {
    "role": "tool",
    "tool_call_id": "call_1",
    "content": "{\"language\":\"python\",\"blockCount\":4}"
  }
]
~~~

下一次模型调用会看到这三条消息，便可以根据工具返回回答「当前板卡使用 MicroPython」。工具参数结构指导模型如何生成参数。应用仍需自行检查工具名称、参数边界和是否允许执行。

### 2.3 工具清单

| 工具 | 输入 | 结果 |
| --- | --- | --- |
| `read_editor` | `section` 为 `overview`、`workspace` 或 `code`，可选 `offset` | 读取任务开始时的项目概要、积木序列化数据或编辑器代码 |
| `read_block_reference` | `section` 为 `catalog`、`examples`、`car_rules`、`driver` 或 `device_workflow`，可选 `offset`，驱动条目可用 `query` 检索 | 返回积木目录、示例、小车规则、驱动接口或设备操作说明 |
| `read_diagnostics` | `section` 为 `overview`、`serial`、`build` 或 `simulation` | 读取当轮预检和状态，或用户勾选附带的日志 |
| `search_project` | 范围为代码、积木或驱动参考，附关键词 | 返回匹配代码行、积木 ID 和字段或驱动接口 |
| `edit_block_fields` | 草稿说明和 1–12 项字段修改 | 对快照做局部修改，预检时核对 Blockly 是否接受字段值。由用户确认应用 |
| `propose_program` | `summary` 加完整 `workspace` 或 `code`，二选一 | 校验并展示草稿，向模型返回是否通过、诊断、积木数和生成代码节选 |

读取工具返回文本时，每页最多 10,000 个 JavaScript 字符串索引单位，`nextOffset` 为下一页偏移或 `null`。草稿工具最多回传 15 条诊断和生成代码的第一页。面板拿到完整的本地预览结果。

### 2.4 循环与终止条件

`BF.aiAgent.run()` 最多请求模型 8 轮。一轮最多处理 8 个工具调用，单个调用的参数字符串最多 160,000 个 JavaScript 字符串索引单位。普通问答返回文本时结束。明确的生成请求最多先用 3 轮查资料；如果仍没有通过预检的草稿，运行时会要求模型直接提交草稿 JSON，失败可修正一次。经本地预检后，答复会展示生成器实际生成的代码或指向完整预览。工具执行异常会转成结构化失败结果，模型可以基于它重试。若服务商标记 `finish_reason: "length"`，Agent 会提示模型缩短内容并继续。轮次耗尽或连续两轮重复读取时，追加一次无工具的结果整理请求。接口不能整理时，由本地生成已完成事项的简要说明。

首个请求报错且错误信息匹配工具调用相关关键词时，Agent 会改用文本工具协议。模型可在正文发出 `{"tool":"read_editor","arguments":{"section":"overview"}}`，应用解析后仍走同一套工具分发逻辑。文本降级和截断重试都占用轮次。普通文本是最终答复。

## 3. 草稿、校验与提交

### 3.1 积木草稿

`propose_program` 接收完整 Blockly workspace，要求 `workspace.blocks.blocks` 是非空数组。运行时先检查当前项目是否仍与任务快照匹配，再调用 `BF.previewWorkspace(..., { nativeSerialization: true })`。应用在单独的只读预览工作区加载草稿，调用对应板卡的 MicroPython 或 Arduino 生成器，并执行现有编辑器的 `preflight()`。

Agent 使用原生序列化路径，以保留 workspace 中的变量等数据。预览加载和生成过程成功、有积木且没有 error 级诊断时，草稿可以提交。warning 可以显示在面板中，积木预检和硬件运行各自需要验证。模型即使在正文声称「通过」，应用按钮的状态依然由本地预览结果决定。

积木应用采用整份 workspace 替换。需求只改一处时，模型也须在草稿中保留其余积木。当前实现通过提示要求模型保留其他功能，应用侧没有按积木 ID 合并，也没有自动比较新旧程序的语义。

### 3.2 MicroPython 源码草稿

源码草稿只支持 MicroPython。生成入口检查文本非空与当前语言，显示草稿并提示源码尚未经过语法检查或实机测试。本地 RGB 快速路径使用现有模板生成并直接进入预览。应用源码时，编辑器进入手动同步模式并标记代码已修改。

### 3.3 用户确认与变更检测

面板在草稿上保存本轮编辑器快照。提交提案和点击应用时，系统比较板卡对象引用、代码同步模式、序列化画布与当前代码。替换已有积木前，编辑器弹出确认对话框，用户确认后还会再次检查。如果应用积木时加载失败，代码会尝试从应用前的序列化快照恢复画布。加载成功后，编辑器重新生成代码并自动保存。

工具清单中只有读取、查询和草稿预览。真实画布写入由面板的应用按钮发起，编译、上传和设备控制走编辑器自己的入口。

## 4. 服务接入、状态与数据

| 项目 | 当前实现 |
| --- | --- |
| API | 服务商配置给出 Base URL、模型、API Key，客户端调用 OpenAI 兼容的 `POST /chat/completions` |
| Electron | 渲染层通过 preload 的 `bridge.ai.chat` 调用主进程 `ai:chat`，主进程发 HTTP 请求 |
| Web | 通过浏览器 `fetch` 请求服务商。服务商需允许浏览器跨域请求 |
| 配置 | 服务商设置含 API Key，由 `ai-settings.js` 保存到当前运行环境的 `localStorage` |
| 会话 | 近期对话在面板内存中，仅记录完成任务的用户消息和最终回复，最多保留 10 条，每条截取前 6,000 个字符串索引单位 |
| 本轮消息 | 工具调用和工具结果保留在 `run()` 的消息数组中。运行结束后不会作为历史逐条保存 |
| 草稿 | 独立保存为面板内存中的 pending，仍与当前快照匹配时可用于追问或手动修正 |
| 停止 | 面板触发 AbortController。Web 请求使用同一 signal，Electron 按请求 ID 调用 `ai:cancelChat`，主进程按发送方和 ID 匹配请求。Agent 同时检查迟到响应和调用间的取消状态 |
| 模型收到的数据 | 用户消息、近期对话、板卡摘要、适用的待应用草稿、以及工具按需取得的项目数据会发往所配置的服务商 |

已有对话记录和草稿在刷新或应用重启后需要重新建立。普通问答和诊断支持 OpenAI 兼容 SSE。Web 直接读取响应流；Electron 通过 IPC 把事件片段交给渲染层。界面边收边显示正文，工具参数在内部拼装并在响应结束后执行。草稿 JSON 独立校验，长代码默认折叠，兼容一次性返回完整响应的服务商。开发排查时可区分接口错误、工具参数错误、Blockly 加载错误、生成器错误和预检诊断。

## 5. 源码入口

| 文件 | 阅读入口 |
| --- | --- |
| `src/renderer/index.html` | AI 面板 DOM 和各脚本的加载顺序 |
| [src/renderer/ai/ai-panel.js](../src/renderer/ai/ai-panel.js) | `sendMessage()`、`onRepairClick()`、`canApply()`、`onApplyClick()` |
| [src/renderer/ai/agent.js](../src/renderer/ai/agent.js) | 工具定义、`runTool()` 和 `run()` |
| [src/renderer/ai/ai-client.js](../src/renderer/ai/ai-client.js) | `chatCompletions()`、`postCompletions()` |
| [src/renderer/ai/ai-settings.js](../src/renderer/ai/ai-settings.js)、`ai-providers.js` | 设置持久化、服务商和模型配置 |
| [src/renderer/ai/prompt.js](../src/renderer/ai/prompt.js)、`blocks/ai/` | 小车规则、积木目录、示例和本地裸机模板 |
| [src/renderer/app.js](../src/renderer/app.js) | `getEditorContext()`、`previewWorkspace()`、`preflight()`、`applyWorkspace()`、`applyAiRawCode()` |
| [src/main/preload.js](../src/main/preload.js)、[src/main/ai-proxy.js](../src/main/ai-proxy.js) | Electron IPC、HTTP 请求代理和取消 |
| [test/unit/ai-agent.test.mjs](../test/unit/ai-agent.test.mjs) | 模型响应桩与 Agent 行为测试 |

## 6. 调试练习与验收

从阅读 `test/unit/ai-agent.test.mjs` 开始。用已配置的模型在应用中打开含积木的项目，再用下面的问题观察行为。

1. 输入「当前画布用了哪些积木？」找到读取项目的步骤，核对答复与实际画布。这里验证了模型能用工具补充上下文。
2. 输入「把等待时间改成两秒，保留其余行为」。展开草稿代码，检查它是否只改变了你要求的行为。草稿生成期间，真实画布应保持原样。
3. 保留草稿，手动改变当前画布，再尝试应用。系统应提示项目已变化并拒绝使用旧草稿。这里验证的是草稿的提交条件。
4. 发起需要多步的任务并点击停止。检查最终状态和迟到工具调用。这里验证的是运行时停止机制。

在项目根目录运行全部单元测试。

~~~powershell
node --test test/unit/*.test.mjs
~~~

持续回归覆盖 Agent、流式传输和编辑器行为。Agent 专项覆盖读取后正常作答、预检反馈再修正、文本协议降级、取消后的迟到调用，项目变化后的草稿拦截，以及只读模式、日志选择、驱动条目检索和明确生成请求的草稿交付。专项测试使用模拟模型响应与预览回调，真实服务商接入、桌面界面交互和硬件运行需要对应的集成验证。
