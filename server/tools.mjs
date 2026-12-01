import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { AsyncLocalStorage } from "node:async_hooks";
import { ENTERPRISE } from "../shared/data.js";

/**
 * Collects the tools a single agent run actually called. AsyncLocalStorage keeps
 * concurrent requests isolated without threading a collector through each tool.
 */
export const toolTrace = new AsyncLocalStorage();

function instrument(meta, handler) {
  return async (input) => {
    const startedAt = Date.now();
    const collector = toolTrace.getStore();
    try {
      const result = await handler(input);
      collector?.push({
        ...meta,
        status: "ok",
        latencyMs: Date.now() - startedAt,
        input,
        output: result,
      });
      return JSON.stringify(result);
    } catch (error) {
      collector?.push({
        ...meta,
        status: "error",
        latencyMs: Date.now() - startedAt,
        input,
        output: { error: error.message },
      });
      throw error;
    }
  };
}

function toolSpec(name, description, schema) {
  return { name, description, schema };
}

export const enterpriseTools = [
  tool(
    instrument(
      { toolName: "get_projects", system: "ERP", action: "erp.project.read" },
      async ({ projectId, status }) => {
        let rows = ENTERPRISE.projects;
        if (projectId) rows = rows.filter((project) => project.id === projectId);
        if (status) rows = rows.filter((project) => project.status === status);
        return {
          source: "ERP",
          retrievedAt: new Date().toISOString(),
          count: rows.length,
          projects: rows,
        };
      },
    ),
    toolSpec(
      "get_projects",
      "从 ERP 查询 AI 项目的合同、客户、交付范围、承诺上线日与项目状态。回答上线问题前必须先调用。",
      z.object({
        projectId: z.string().optional().describe("项目编号，例如 PRJ-2026-031"),
        status: z.string().optional().describe("项目状态，例如 上线准备"),
      }),
    ),
  ),

  tool(
    instrument(
      { toolName: "get_model_releases", system: "PLM", action: "plm.model_release.read" },
      async ({ projectId }) => {
        const rows = projectId
          ? ENTERPRISE.modelReleases.filter((release) => release.project === projectId)
          : ENTERPRISE.modelReleases;
        return {
          source: "PLM",
          retrievedAt: new Date().toISOString(),
          count: rows.length,
          releases: rows,
        };
      },
    ),
    toolSpec(
      "get_model_releases",
      "从 PLM 查询模型版本、评测通过数、发布门禁与待签项。上线前必须核对模型是否可发布。",
      z.object({
        projectId: z.string().optional().describe("关联的项目编号"),
      }),
    ),
  ),

  tool(
    instrument(
      { toolName: "get_delivery_tasks", system: "MES", action: "mes.delivery_task.read" },
      async ({ projectId }) => {
        const rows = projectId
          ? ENTERPRISE.deliveryTasks.filter((task) => task.project === projectId)
          : ENTERPRISE.deliveryTasks;
        return {
          source: "MES",
          retrievedAt: new Date().toISOString(),
          count: rows.length,
          tasks: rows,
        };
      },
    ),
    toolSpec(
      "get_delivery_tasks",
      "从 MES 查询项目交付任务、部署与联调工序进度、预计完成日。",
      z.object({
        projectId: z.string().optional().describe("关联的项目编号"),
      }),
    ),
  ),

  tool(
    instrument(
      { toolName: "get_delivery_resources", system: "WMS", action: "wms.resource.read" },
      async ({ sku }) => {
        const rows = sku
          ? ENTERPRISE.resources.filter((item) => item.sku === sku)
          : ENTERPRISE.resources;
        return {
          source: "WMS",
          retrievedAt: new Date().toISOString(),
          count: rows.length,
          resources: rows,
        };
      },
    ),
    toolSpec(
      "get_delivery_resources",
      "从 WMS 查询边缘设备、License、备件库存、缺口、在途数量、预计到货日与替代方案。",
      z.object({
        sku: z.string().optional().describe("资源编码，例如 EdgeBox-X1"),
      }),
    ),
  ),

  tool(
    instrument(
      { toolName: "get_customer", system: "CRM", action: "crm.customer.read" },
      async ({ name }) => {
        const customer = ENTERPRISE.customers.find((row) => row.name === name) ?? null;
        return {
          source: "CRM",
          retrievedAt: new Date().toISOString(),
          customer,
        };
      },
    ),
    toolSpec(
      "get_customer",
      "从 CRM 查询客户等级、合同条款、上线窗口违约规则和客户交付偏好。",
      z.object({
        name: z.string().describe("客户名称，例如 远洋智造"),
      }),
    ),
  ),

  tool(
    instrument(
      {
        toolName: "create_launch_change",
        system: "ERP",
        action: "erp.launch_change.draft",
        mutating: true,
      },
      async ({ projectId, newDate, reason }) => {
        const project = ENTERPRISE.projects.find((row) => row.id === projectId);
        if (!project) throw new Error(`未找到项目 ${projectId}`);
        const oldLabel = project.goLive.slice(5);
        const newLabel = newDate.slice(5);
        const deltaDays = Math.round(
          (new Date(`${newDate}T00:00:00`) - new Date(`${project.goLive}T00:00:00`)) / 86400000,
        );
        return {
          requiresApproval: true,
          message: "已生成上线窗口变更草稿；尚未写入 ERP，必须由用户在审批卡确认。",
          approval: {
            id: "APR-LIVE",
            type: "delivery",
            title: `上线窗口变更 · ${projectId}`,
            shortTitle: "上线变更",
            order: project.id,
            customer: project.customer,
            oldDate: project.goLive,
            newDate,
            oldDateLabel: oldLabel,
            newDateLabel: newLabel,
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
          },
        };
      },
    ),
    toolSpec(
      "create_launch_change",
      "生成上线窗口变更草稿供用户审批。调用它不会写 ERP；只有用户在前端确认后才执行。当用户明确要求修改上线日时使用。",
      z.object({
        projectId: z.string().describe("项目编号"),
        newDate: z.string().describe("新的上线日，ISO 格式 YYYY-MM-DD"),
        reason: z.string().describe("变更原因，包含模型评测、交付进度或设备到货依据"),
      }),
    ),
  ),
];

export const TOOL_COUNT = enterpriseTools.length;
