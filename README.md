# 智枢 · AI 项目集成系统

一个把 **PLM / PIM / DAM / ERP / MES / WMS / CRM / BI / OA** 收进同一个决策面的全栈项目。

面向 **AI 软件与数字化项目公司**：覆盖 AI 基础软件、应用软件、数字文化创意软件研发，以及信息系统集成、数据处理、技术咨询与策划类项目。前端是 **React + Vite**；Agent 使用 **DeepAgents（LangChain）** 编排 6 个企业工具，并遵守“只读直连、写操作必须人工确认”的边界。没有配置模型 Key 时，会自动回退到确定性的本地决策引擎，页面、审批流和证据链仍然可以完整运行。

## 它解决什么

过去判断一个 AI 项目能否按时上线，要在 ERP 查项目合同、PLM 查模型评测、MES 查联调进度、WMS 查边缘设备、CRM 查客户条款，再去 OA 发起审批。

智枢把这些动作合成一次对话：

1. Agent 并行取证，回答“这周能不能上线”，并给出证据与概率。
2. 需要写库时，不直接执行：先生成一张跨系统审批卡。
3. 人确认后，按 saga 顺序回写 ERP / 采购 / 价格 / 质量系统，再创建 OA 审批单；任一步失败可逆向补偿。
4. 所有字段调用、耗时、`request_id` 都进入右侧执行轨迹，可导出审计 JSON。

## 页面

- **决策台**：AI 汇总对话、跨系统取证卡、准时上线概率、审批卡；Agent 执行时显示实时进度条。
- **审批中心**：跨系统待办按影响排序，支持筛选、搜索、查看证据、提交与草稿编辑。
- **系统地图**：9 个系统的分层、权限、可读字段、同步状态与接入关系。
- **执行轨迹**：每次工具调用的耗时瀑布流、重试记录、字段级脱敏说明与审计导出。

## 快速启动

环境：Node.js 20+（本项目在 Node 24 下开发）。

```bash
npm install
npm run dev
```

- Web：`http://localhost:5173`
- Agent API：`http://localhost:8787`

生产构建：

```bash
npm run build
npm start
# http://localhost:8787
```

## 配置真实 DeepAgents 模型

复制 `.env.example` 为 `.env`，填入任意 OpenAI-compatible 模型：

```dotenv
# DeepSeek（默认示例）
DEEPSEEK_API_KEY=sk-...
OPENAI_BASE_URL=https://api.deepseek.com/v1
OPENAI_MODEL=deepseek-chat

# 或 OpenAI
# OPENAI_API_KEY=sk-...
# OPENAI_BASE_URL=
# OPENAI_MODEL=gpt-4o-mini
```

没有 Key 时 `/api/health` 返回 `mode: "demo"`，使用 `server/agent.mjs` 里的确定性回退；有 Key 时返回 `mode: "deepagents"`，由 DeepAgents 进行规划、工具调用与答案合成。

## 架构

```text
React / Vite
  ├─ 决策台 · 审批中心 · 系统地图
  ├─ 执行轨迹 · 审批弹窗 · 命令面板
  └─ /api/agent/chat
          │
Express (server/index.mjs)
  └─ DeepAgents createDeepAgent
       ├─ get_projects            ERP  只读
       ├─ get_model_releases      PLM  只读
       ├─ get_delivery_tasks      MES  只读
       ├─ get_delivery_resources  WMS  只读
       ├─ get_customer            CRM  只读
       └─ create_launch_change    ERP  仅生成待审批草稿
          │
       HITL: 人确认 → /api/approvals/:id/submit
          └─ saga: 写业务系统 → 创建 OA → 通知协作群
```

关键文件：

| 文件 | 职责 |
| --- | --- |
| `src/App.jsx` | 全局状态、Agent 调用、审批状态、快捷键 |
| `src/components/` | 决策台、审批中心、系统地图、右栏、弹层 |
| `src/styles.css` | 基础设计系统与响应式 |
| `src/theme-light.css` | 白色企业控制台主题（默认启用） |
| `server/agent.mjs` | DeepAgents 实例、系统提示、工具轨迹、回退引擎 |
| `server/tools.mjs` | 6 个企业工具，`AsyncLocalStorage` 隔离每次调用的 trace |
| `shared/data.js` | 前端与 Agent 共用的系统、项目、模型版本、交付资源、审批数据 |

## API

```http
GET  /api/health
POST /api/agent/chat
     { "message": "...", "roleId": "delivery", "history": [] }

POST /api/approvals/:id/submit
     { "order": "...", "type": "delivery", "newDate": "2026-11-27",
       "reason": "...", "idempotencyKey": "..." }
```

`POST /api/approvals/:id/submit` 是幂等的；同一 `idempotencyKey` 重放会返回第一次的 OA 单号。

## 权限与安全边界

- 系统管理员 / 项目交付视角：可写 ERP / OA，但写操作必须二次确认。
- 研发 / 商务 / 财务负责人视角：只读；提交按钮收起，字段按角色裁剪。
- Agent 工具层只暴露授权对象，未授权字段不进入模型上下文。
- 写操作不会由模型直接完成：工具只能生成草稿，真正执行由独立的审批 API 完成。
- 当前版本使用本地示例数据；接入生产前需替换为真实 OAuth、RBAC 与企业系统连接器，并补齐持久化审计。

## 说明

- 初始对话与审批卡为本地示例数据；在输入框中继续提问会调用后端 Agent。
- 审批提交会调用本地 API 并更新页面状态，不会写入外部业务系统。
