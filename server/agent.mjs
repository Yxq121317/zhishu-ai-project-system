import { createDeepAgent } from "deepagents";
import { ChatOpenAI } from "@langchain/openai";
import { ENTERPRISE, ROLE_OPTIONS } from "../shared/data.js";
import { enterpriseTools, toolTrace } from "./tools.mjs";

const DEFAULT_MODEL = "deepseek-chat";

function getModelConfig() {
  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const apiKey = deepseekKey || openaiKey || "";
  const baseURL =
    process.env.OPENAI_BASE_URL ||
    (deepseekKey && !openaiKey ? "https://api.deepseek.com/v1" : undefined);
  const model = process.env.OPENAI_MODEL || (baseURL?.includes("deepseek") ? DEFAULT_MODEL : "gpt-4o-mini");
  return { apiKey, baseURL, model };
}

const config = getModelConfig();
const agentCache = new Map();

export function getAgentHealth() {
  return {
    engine: "DeepAgents",
    configured: Boolean(config.apiKey),
    mode: config.apiKey ? "deepagents" : "demo",
    model: config.apiKey ? config.model : "local-demo",
    tools: enterpriseTools.length,
    baseURL: config.baseURL || "https://api.openai.com/v1",
  };
}

function systemPrompt(roleId) {
  const role = ROLE_OPTIONS.find((item) => item.id === roleId) ?? ROLE_OPTIONS[0];
  const readOnly = !role.writable;
  return `你是智枢，一个面向 AI 软件与数字化项目公司的企业项目集成 Agent。你所在企业做 AI 基础软件、应用软件、数字文化创意软件，以及信息系统集成、数据处理与技术咨询服务。

当前用户：${role.name}（${role.label} · ${role.sub}）
当前日期：2026-11-22（Asia/Shanghai）
当前权限：${readOnly ? "只读；不得提出已写入，不得调用任何写操作工具。" : "ERP 上线日与 OA 审批可写；所有写操作必须先由用户确认。"}

你只连接这九个系统：PLM、PIM、DAM、ERP、MES、WMS、CRM、BI、OA。不要提及其他系统或业务模块。

工作规则：
1. 先理解问题，再规划取证步骤；能用工具查的，绝不凭记忆回答。
2. 典型链路：ERP 查项目合同 → PLM 查模型评测 → MES 查交付联调 → WMS 查设备/License → CRM 查客户条款。
3. 只使用工具返回的事实。工具没返回的字段，明确说“我无权限/没有这个字段”，不要编造。
4. 需要改上线日时，调用 create_launch_change 生成待审批草稿，并告诉用户去右侧审批卡确认。绝不能声称已经写入 ERP 或 OA。
5. 结论先行：第一句话必须是“能/不能/有条件能”或一个明确判断。随后用 2-4 条短证据支撑。
6. 中文回答，控制在 220 字以内；不用 Markdown 表格；可以用「•」列点；最后一行给“下一步：……”。
7. 语气冷静、务实，不卖弄技术。`;
}

function getAgent(roleId) {
  const role = ROLE_OPTIONS.find((item) => item.id === roleId) ?? ROLE_OPTIONS[0];
  if (agentCache.has(role.id)) return agentCache.get(role.id);

  const model = new ChatOpenAI({
    apiKey: config.apiKey,
    model: config.model,
    temperature: 0,
    maxRetries: 2,
    timeout: 60_000,
    ...(config.baseURL ? { configuration: { baseURL: config.baseURL } } : {}),
  });

  const agent = createDeepAgent({
    model,
    tools: role.writable
      ? enterpriseTools
      : enterpriseTools.filter((item) => item.name !== "create_launch_change"),
    systemPrompt: systemPrompt(role.id),
  });

  agentCache.set(role.id, agent);
  return agent;
}

function contentToText(content) {
  if (typeof content === "string") return content.trim();
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      if (typeof part === "string") return part;
      return part?.text ?? part?.content ?? "";
    })
    .filter(Boolean)
    .join("\n")
    .trim();
}

function messageType(message) {
  return message?.getType?.() ?? message?.type ?? message?.role ?? "";
}

function summarizeOutput(toolName, output) {
  if (!output) return "已执行";
  if (toolName === "get_projects") {
    return `${output.count ?? 0} 个项目 · ${(output.projects ?? []).map((project) => project.id).join(" / ")}`;
  }
  if (toolName === "get_model_releases") {
    const release = output.releases?.[0];
    return release
      ? `${release.version} · 评测 ${release.evaluationsPassed}/${release.evaluationsTotal}`
      : "未找到模型版本";
  }
  if (toolName === "get_delivery_tasks") {
    const task = output.tasks?.[0];
    return task
      ? `${task.stage} ${task.done}/${task.total} · 预计 ${task.projectedFinish}`
      : "未找到交付任务";
  }
  if (toolName === "get_delivery_resources") {
    const resource = output.resources?.[0];
    return resource
      ? `可用 ${resource.available} · 缺 ${resource.shortage} 台 · 到货 ${resource.eta ?? "待定"}`
      : "未找到资源";
  }
  if (toolName === "get_customer") {
    return output.customer ? `${output.customer.name} · ${output.customer.tier}` : "未找到客户";
  }
  if (toolName === "create_launch_change") {
    return `待审批 · ${output.approval?.newDate ?? ""}`;
  }
  return "已执行";
}

function publicTrace(records) {
  return records.map((record, index) => {
    const meta = demoMeta(record.toolName);
    return {
      id: `live-${index}`,
      index: String(index + 1).padStart(2, "0"),
      system: record.system,
      action: record.action,
      title: meta.title,
      detail: record.detail ?? summarizeOutput(record.toolName, record.output),
      meta: `${record.latencyMs} ms`,
      latency: record.latencyMs,
      status: record.status ?? "ok",
      retry: Boolean(record.retry),
      requestId: `req_${Math.random().toString(16).slice(2, 8)}`,
      records: 1,
      output: record.output,
      input: record.input,
    };
  });
}

function demoMeta(toolName) {
  const map = {
    get_projects: { title: "读取项目与合同" },
    get_model_releases: { title: "读取模型发布门禁" },
    get_delivery_tasks: { title: "读取交付与联调进度" },
    get_delivery_resources: { title: "读取交付资源与到货" },
    get_customer: { title: "读取客户上线条款" },
    create_launch_change: { title: "生成上线窗口待审批草稿" },
  };
  return map[toolName] ?? { title: "企业系统调用" };
}

function extractDate(text) {
  const iso = text.match(/(20\d{2}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  const short = text.match(/(\d{1,2})\s*[月/-]\s*(\d{1,2})/);
  if (short) {
    const month = String(Number(short[1])).padStart(2, "0");
    const day = String(Number(short[2])).padStart(2, "0");
    return `2026-${month}-${day}`;
  }
  return "2026-11-28";
}

function traceRecord(record) {
  return {
    ...record,
    latencyMs: record.latencyMs ?? 240 + Math.floor(Math.random() * 620),
    status: record.status ?? "ok",
  };
}

const DEMO_OUTPUTS = {
  get_projects: {
    count: 2,
    projects: [{ id: "PRJ-2026-031" }, { id: "PRJ-2026-032" }],
  },
  get_model_releases: {
    releases: [{ version: "v3.2.1", evaluationsPassed: 18, evaluationsTotal: 20 }],
  },
  get_delivery_tasks: {
    tasks: [{ stage: "现场联调", done: 40, total: 60, projectedFinish: "2026-11-26" }],
  },
  get_delivery_resources: {
    resources: [{ available: 0, shortage: 25, eta: "2026-11-26" }],
  },
  get_customer: {
    customer: { name: "远洋智造", tier: "战略客户" },
  },
};

function buildDemoTrace(records) {
  return publicTrace(
    records.map((record) =>
      traceRecord({
        ...record,
        output: DEMO_OUTPUTS[record.toolName],
        retry: record.toolName === "get_delivery_tasks",
        detail:
          record.toolName === "get_delivery_tasks"
            ? "现场联调 40/60 · 预计 11-26 完成 · 首调超时已重试"
            : record.toolName === "get_delivery_resources"
              ? "可用 0 · 缺 25 台 · 库位 A-01-03 · 11-26 到货"
              : record.toolName === "get_model_releases"
                ? "v3.2.1 · 评测 18/20 · 2 项待签"
                : record.toolName === "get_customer"
                  ? "远洋智造 · 战略客户 · 窗口内变更无罚则"
                  : record.toolName === "get_projects"
                    ? "PRJ-2026-031 · VisionGuard V3.2 · 上线 11-25"
                    : undefined,
      }),
    ),
  );
}

function demoLatency() {
  return 940 + Math.floor(Math.random() * 420);
}

function draftApproval(newDate, reason) {
  const project = ENTERPRISE.projects[0];
  const deltaDays = Math.round(
    (new Date(`${newDate}T00:00:00`) - new Date(`${project.goLive}T00:00:00`)) / 86400000,
  );
  return {
    id: "APR-LIVE",
    type: "delivery",
    title: `上线窗口变更 · ${project.id}`,
    shortTitle: "上线变更",
    order: project.id,
    customer: project.customer,
    oldDate: project.goLive,
    newDate,
    oldDateLabel: project.goLive.slice(5),
    newDateLabel: newDate.slice(5),
    delta: `${deltaDays >= 0 ? "+" : ""}${deltaDays} 天`,
    qty: project.sites,
    qtyUnit: "个站点",
    shortage: 25,
    shortageUnit: "台",
    shortageItem: "EdgeBox-X1",
    eta: "2026-11-26",
    reason,
    requester: "陈曦",
    dept: "项目交付",
    priority: "high",
    priorityLabel: "高优先级",
    sla: "42 分钟",
    status: "pending",
    oaId: null,
    amount: "¥0 违约风险",
    impact: "提交后同步更新 ERP 项目上线日，并创建 OA 审批；任一步失败自动回滚。",
  };
}

/**
 * Deterministic fallback. Keeps the product fully demoable without an LLM key,
 * while preserving the same evidence and HITL contract as the DeepAgents path.
 */
export function runDemoAgent({ message, roleId = "delivery" }) {
  const project = ENTERPRISE.projects[0];
  const release = ENTERPRISE.modelReleases[0];
  const task = ENTERPRISE.deliveryTasks[0];
  const resource = ENTERPRISE.resources[0];
  const role = ROLE_OPTIONS.find((item) => item.id === roleId) ?? ROLE_OPTIONS[0];
  const wantsChange = /改到|改期|变更|推迟|延后|提前/.test(message);
  const wantsSummary = /领导|汇报|一页|摘要|整理/.test(message);
  const wantsResource = /EdgeBox|设备|资源|替代|库存|License/.test(message);

  if (wantsChange && role.writable) {
    const newDate = extractDate(message);
    const approval = draftApproval(
      newDate,
      `按用户要求将上线窗口调整至 ${newDate}；EdgeBox-X1 预计 11-26 到货，PLM 评测剩余 2 项。`,
    );
    const records = [
      traceRecord({ toolName: "get_projects", system: "ERP", action: "erp.project.read" }),
      traceRecord({ toolName: "get_model_releases", system: "PLM", action: "plm.model_release.read" }),
      traceRecord({ toolName: "create_launch_change", system: "ERP", action: "erp.launch_change.draft" }),
    ];
    return {
      answer: `可以改，但不会直接写库。\n\n• 原上线日：${project.goLive}；新上线日：${newDate}（${approval.delta}）。\n• PLM 评测剩余 2 项，EdgeBox-X1 预计 11-26 到货。\n• 我已生成变更草稿，需你在右侧审批卡确认后，才更新 ERP 并发起 OA 审批。\n\n下一步：确认新上线日与变更原因，点击「确认提交」。`,
      trace: buildDemoTrace(records),
      approvalDraft: approval,
      mode: "demo",
      latencyMs: demoLatency(),
    };
  }

  if (wantsSummary) {
    return {
      answer: `一页纸已生成，可以直接转给领导。\n\n• 判断：${project.id} 无法按 11-25 上线，建议改到 11-27。\n• 原因：PLM 评测 18/20，EdgeBox-X1 缺 25 台，现场联调 40/60。\n• 影响：1 个项目、6 个站点；客户窗口内变更无罚则。\n\n下一步：打开「一页纸摘要」复制或下载。`,
      trace: buildDemoTrace([
        { toolName: "get_projects", system: "ERP", action: "erp.project.read" },
        { toolName: "get_model_releases", system: "PLM", action: "plm.model_release.read" },
        { toolName: "get_delivery_tasks", system: "MES", action: "mes.delivery_task.read" },
        { toolName: "get_delivery_resources", system: "WMS", action: "wms.resource.read" },
        { toolName: "get_customer", system: "CRM", action: "crm.customer.read" },
      ]),
      summary: true,
      mode: "demo",
      latencyMs: demoLatency(),
    };
  }

  if (wantsResource) {
    return {
      answer: `缺的不是“没采购”，是到货与联调节奏错位。\n\n• EdgeBox-X1 可用 0，交付缺口 25 台，库位 A-01-03。\n• 在途 25 台，预计 11-26 到货；可覆盖核心站点，但联调会压到 11-27。\n• 高配 EdgeBox-X1H 仅 8 台且已被占用，可替代但成本 +18%。\n\n下一步：要抢回 11-26，需走加急采购或与客户确认 11-27 分批上线。`,
      trace: buildDemoTrace([
        { toolName: "get_delivery_resources", system: "WMS", action: "wms.resource.read" },
        { toolName: "get_delivery_tasks", system: "MES", action: "mes.delivery_task.read" },
        { toolName: "get_projects", system: "ERP", action: "erp.project.read" },
      ]),
      mode: "demo",
      latencyMs: demoLatency(),
    };
  }

  return {
    answer: `不能按 11-25 上线；按当前节奏预计 11-27 收口。\n\n• ERP：${project.id} 合同 ¥1,260,000，承诺 11-25 上线。\n• PLM：${release.version} 评测 ${release.evaluationsPassed}/${release.evaluationsTotal}，仍有 2 项待签。\n• MES：${task.stage} ${task.done}/${task.total}，首调超时后已重试。\n• WMS：${resource.sku} 缺 ${resource.shortage} 台，预计 ${resource.eta} 到货。\n\n下一步：把上线日改到 11-27，并走 OA 审批。`,
    trace: buildDemoTrace([
      { toolName: "get_projects", system: "ERP", action: "erp.project.read" },
      { toolName: "get_model_releases", system: "PLM", action: "plm.model_release.read" },
      { toolName: "get_delivery_tasks", system: "MES", action: "mes.delivery_task.read" },
      { toolName: "get_delivery_resources", system: "WMS", action: "wms.resource.read" },
    ]),
    mode: "demo",
    latencyMs: demoLatency(),
  };
}

export async function runAgent({ message, roleId, history = [] }) {
  if (!config.apiKey) {
    return runDemoAgent({ message, roleId });
  }

  const trace = [];
  const started = Date.now();
  try {
    const agent = getAgent(roleId);
    const prior = (Array.isArray(history) ? history : [])
      .filter((item) => item?.content)
      .slice(-8)
      .map((item) => ({
        role: item.role === "assistant" ? "assistant" : "user",
        content: String(item.content),
      }));

    const result = await toolTrace.run(trace, () =>
      agent.invoke(
        { messages: [...prior, { role: "user", content: message }] },
        { recursionLimit: 24 },
      ),
    );

    const messages = result.messages ?? [];
    const final = [...messages]
      .reverse()
      .find((item) => messageType(item) === "ai" && contentToText(item.content));

    const draftRecord = trace.find((item) => item.toolName === "create_launch_change");
    return {
      answer: contentToText(final?.content) || "我已经完成取证，但没有生成可展示的结论。请补充项目号后再试。",
      trace: publicTrace(trace),
      approvalDraft: draftRecord?.output?.approval ?? null,
      mode: "deepagents",
      model: config.model,
      latencyMs: Date.now() - started,
    };
  } catch (error) {
    const fallback = runDemoAgent({ message, roleId });
    return {
      ...fallback,
      fallbackReason: `DeepAgents 调用失败，已回退到本地决策引擎：${String(error?.message ?? error).slice(0, 180)}`,
    };
  }
}
