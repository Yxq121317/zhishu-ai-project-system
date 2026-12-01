import "dotenv/config";
import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { APPROVALS, SYSTEMS } from "../shared/data.js";
import { getAgentHealth, runAgent } from "./agent.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.AGENT_PORT || 8787);
const startedAt = Date.now();
const submittedApprovals = new Map();

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "zhishu-agent",
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    agent: getAgentHealth(),
  });
});

app.get("/api/systems", (_req, res) => {
  res.json({ systems: SYSTEMS });
});

app.get("/api/approvals", (_req, res) => {
  res.json({ approvals: APPROVALS });
});

app.post("/api/agent/chat", async (req, res) => {
  const message = String(req.body?.message ?? "").trim();
  const roleId = String(req.body?.roleId ?? "planner");
  const history = Array.isArray(req.body?.history) ? req.body.history : [];

  if (!message) {
    return res.status(400).json({ error: "message is required" });
  }
  if (message.length > 2_000) {
    return res.status(413).json({ error: "message too long" });
  }

  try {
    const result = await runAgent({ message, roleId, history });
    res.json({
      ...result,
      engine: "DeepAgents",
      at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[agent] unhandled", error);
    res.status(500).json({ error: "Agent 暂时不可用，请稍后重试。" });
  }
});

app.post("/api/approvals/:id/submit", async (req, res) => {
  const { id } = req.params;
  const idempotencyKey = String(req.body?.idempotencyKey ?? `${id}:default`);
  const newDate = String(req.body?.newDate ?? "2026-11-27");
  const reason = String(req.body?.reason ?? "").slice(0, 500);
  const order = String(req.body?.order ?? "PRJ-2026-031").slice(0, 80);
  const type = String(req.body?.type ?? "delivery");
  const title = String(req.body?.title ?? "上线窗口变更").slice(0, 120);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
    return res.status(400).json({ error: "newDate must be YYYY-MM-DD" });
  }

  if (submittedApprovals.has(idempotencyKey)) {
    return res.json({ ...submittedApprovals.get(idempotencyKey), idempotent: true });
  }

  const oaId = `OA-2026-${1182 + submittedApprovals.size}`;
  const writeStep = {
    delivery: {
      key: "erp",
      label: "更新 ERP 项目上线日",
      detail: `${order} · ${newDate}`,
      durationMs: 380,
    },
    purchase: {
      key: "po",
      label: "更新采购单加急标记",
      detail: `${order} · 预计 ${newDate} 到货`,
      durationMs: 360,
    },
    price: {
      key: "quote",
      label: "写入报价例外",
      detail: `${order} · 新价格条件已落库`,
      durationMs: 320,
    },
    quality: {
      key: "quality",
      label: "记录验收让步结论",
      detail: `${order} · 交付质量台账已更新`,
      durationMs: 300,
    },
  }[type] ?? {
    key: "erp",
    label: "写入业务系统",
    detail: `${order} · 已确认`,
    durationMs: 340,
  };

  const payload = {
    ok: true,
    approvalId: id,
    oaId,
    newDate,
    reason,
    title,
    submittedAt: new Date().toISOString(),
    saga: [
      { ...writeStep, status: "done" },
      {
        key: "oa",
        label: "创建 OA 审批单",
        detail: `${oaId} · ${title} / 会签`,
        status: "done",
        durationMs: 420,
      },
      {
        key: "notify",
        label: "通知相关协作群",
        detail: "企业微信 · 内部提醒",
        status: "done",
        durationMs: 180,
      },
    ],
  };

  submittedApprovals.set(idempotencyKey, payload);
  res.json(payload);
});

const distDir = path.join(__dirname, "..", "dist");
const hasBuild = fs.existsSync(path.join(distDir, "index.html"));

if (hasBuild) {
  app.use(express.static(distDir, { maxAge: "1h", index: false }));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(distDir, "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.type("text/plain").send(
      "Zhishu Agent is running. Start the React client with `npm run dev:web` or build with `npm run build`.",
    );
  });
}

app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
});

app.use((error, _req, res, _next) => {
  console.error("[server]", error);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, "0.0.0.0", () => {
  const health = getAgentHealth();
  console.log(`[zhishu] agent listening on http://127.0.0.1:${PORT}`);
  console.log(
    `[zhishu] mode=${health.mode} model=${health.model} tools=${health.tools} build=${hasBuild ? "served" : "none"}`,
  );
});
