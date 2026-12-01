import React from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Database,
  FileText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AgentAvatar, RichText, StatusDot, SystemLogo, cx } from "../lib/ui.jsx";

const PLAN_STEPS = [
  { label: "取项目", system: "ERP", state: "done" },
  { label: "查评测", system: "PLM", state: "done" },
  { label: "查交付", system: "MES · WMS", state: "done" },
  { label: "合成上线", system: "智枢", state: "done" },
  { label: "上线审批", system: "等你", state: "active" },
];

const EVIDENCE = [
  {
    code: "ERP",
    label: "项目合同",
    result: "1 个项目待上线",
    detail: "PRJ-2026-031 · 合同 ¥1,260,000 · 承诺 11-25 · 远洋智造",
    meta: "412 ms",
    status: "ok",
  },
  {
    code: "PLM",
    label: "模型发布",
    result: "评测 18 / 20",
    detail: "VisionGuard v3.2.1 · 2 项待签 · 发布门禁未通过",
    meta: "336 ms",
    status: "warn",
  },
  {
    code: "MES",
    label: "交付任务",
    result: "现场联调 40 / 60",
    detail: "首调超时，自动重试成功 · 预计 11-26 完成",
    meta: "1.18 s",
    status: "warn",
  },
  {
    code: "WMS",
    label: "交付资源",
    result: "EdgeBox-X1 缺 25 台",
    detail: "库位 A-01-03 · 预计 11-26 到货 · 无直接替代",
    meta: "268 ms",
    status: "warn",
  },
];

function MessageFrame({ message, role, children }) {
  const isUser = message.role === "user";
  return (
    <article className={cx("message", isUser ? "is-user" : "is-assistant")}>
      {!isUser ? (
        <div className="message-avatar">
          <AgentAvatar size={34} />
        </div>
      ) : null}

      <div className="message-main">
        {!isUser ? (
          <div className="message-meta">
            <strong>智枢</strong>
            <span className="message-tag">决策总线</span>
            <time>{message.time}</time>
          </div>
        ) : null}
        {children}
      </div>

      {isUser ? (
        <div className="user-avatar" title={`${role.name} · ${role.label}`}>
          {role.initial}
        </div>
      ) : null}
    </article>
  );
}

function Intro({ role }) {
  return (
    <div className="intro">
      <p className="intro-lead">
        我是 <strong>智枢</strong>。你说一句话，我去 PLM / ERP / MES / WMS / OA / CRM 里把事办了。
      </p>
      <p className="intro-sub">
        只读的直接给结果，要写库的先出审批卡；九个系统之外的字段，我不会给你。
      </p>
      <div className="capability-row">
        <span>
          <StatusDot />
          8 个只读连接
        </span>
        <span>
          <StatusDot status={role.writable ? "warn" : "muted"} />
          {role.writable ? "2 个可写" : "0 个可写 · 只读"}
        </span>
        <span>
          <ShieldCheck size={13} />
          权限继承自 {role.label}
        </span>
      </div>
    </div>
  );
}

function PlanTrack({ approval }) {
  const submitted = approval?.status === "submitted" || approval?.status === "done";
  const steps = PLAN_STEPS.map((step, index) =>
    index === PLAN_STEPS.length - 1 && submitted
      ? { ...step, state: "done", label: "变更已提交", system: "ERP · OA" }
      : step,
  );
  return (
    <div className="plan-track" aria-label="执行步骤">
      {steps.map((step, index) => (
        <div className={cx("plan-step", `is-${step.state}`)} key={step.label}>
          <span className="plan-index">
            {step.state === "done" ? <Check size={11} strokeWidth={2.6} /> : index + 1}
          </span>
          <span className="plan-copy">
            <strong>{step.label}</strong>
            <small>{step.system}</small>
          </span>
        </div>
      ))}
    </div>
  );
}

function EvidenceCard({ onOpenSystem, onOpenTrace }) {
  return (
    <div className="evidence-card">
      <div className="evidence-head">
        <div className="evidence-title">
          <span className="mini-icon">
            <Database size={14} />
          </span>
          <strong>跨系统取证</strong>
          <span className="evidence-count">4 个系统 · 9 条记录</span>
        </div>
        <button className="text-button" onClick={onOpenTrace}>
          查看链路
          <ArrowUpRight size={13} />
        </button>
      </div>
      <div className="evidence-list">
        {EVIDENCE.map((item) => (
          <button className="evidence-row" key={item.code} onClick={() => onOpenSystem(item.code)}>
            <SystemLogo code={item.code} size="sm" />
            <span className="evidence-main">
              <span className="evidence-name">
                {item.code} <em>· {item.label}</em>
              </span>
              <strong>{item.result}</strong>
              <small>{item.detail}</small>
            </span>
            <span className="evidence-tail">
              <span className={cx("latency", item.status === "warn" && "is-warn")}>{item.meta}</span>
              <StatusDot status={item.status} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Analysis({ message, approval, onOpenSystem, onOpenTrace, onOpenSummary, onLocateApproval }) {
  return (
    <>
      <p className="answer-lead">
        不能。按当前节奏，<strong>PRJ-2026-031 预计 11-27 上线</strong>，客户验收窗口仍在。
      </p>
      <PlanTrack approval={approval} />
      <div className="insight">
        <span className="insight-icon">
          <AlertTriangle size={16} />
        </span>
        <div className="insight-copy">
          <span className="insight-label">卡点</span>
          <p>
            PLM 评测还剩 <strong>2 项</strong>，EdgeBox-X1 缺 <strong>25 台</strong>；
            现场联调 40/60，预计 11-27 收口。
          </p>
        </div>
        <div className="probability">
          <b>18%</b>
          <span>准时上线概率</span>
        </div>
      </div>
      <EvidenceCard onOpenSystem={onOpenSystem} onOpenTrace={onOpenTrace} />
      <div className="answer-actions">
        <button className="text-button" onClick={onOpenSummary}>
          <FileText size={13} />
          生成领导摘要
        </button>
        <span className="answer-action-note">数据截至 21:16 · 可追溯</span>
      </div>
    </>
  );
}

function Confirm({ approval, role, onLocateApproval, onOpenApproval }) {
  const submitted = approval?.status === "submitted";
  const done = approval?.status === "done";
  const completed = submitted || done;
  return (
    <div className={cx("confirm-message", completed && "is-done")}>
      <span className="confirm-icon">
        {completed ? <CheckCircle2 size={16} /> : <ShieldCheck size={16} />}
      </span>
      <div>
        <strong>
          {completed
            ? "已提交，审批链路自动执行"
            : role.writable
              ? "最后一步需要你拍板"
              : "最后一步需要项目交付拍板"}
        </strong>
        <p>
          {completed
            ? `ERP 上线日已更新为 ${approval.newDateLabel}，OA 审批单 ${approval.oaId ?? "已创建"}；任一步失败自动回滚。`
            : "右边的审批卡会同时改 ERP 上线日、发起 OA 审批；任一步失败会自动回滚。"}
        </p>
      </div>
      <button
        className="mini-primary"
        onClick={completed ? () => onOpenApproval(approval.id) : onLocateApproval}
      >
        {completed ? "查看审批" : role.writable ? "定位审批卡" : "查看只读详情"}
      </button>
    </div>
  );
}

function AgentAnswer({ message, onOpenTrace, onOpenSummary }) {
  const meta = message.meta ?? {};
  return (
    <>
      <RichText text={message.text} />
      <div className="answer-footer">
        <span className="engine-chip">
          <Sparkles size={12} />
          {meta.mode === "deepagents" ? "DeepAgents" : "本地决策引擎"}
          {meta.model ? <em>{meta.model}</em> : null}
        </span>
        {meta.latencyMs ? <span className="answer-latency">{(meta.latencyMs / 1000).toFixed(1)}s</span> : null}
        {message.trace?.length ? (
          <button className="text-button" onClick={onOpenTrace}>
            查看 {message.trace.length} 步取证
            <ArrowUpRight size={13} />
          </button>
        ) : null}
        {meta.summary ? (
          <button className="text-button" onClick={onOpenSummary}>
            <FileText size={13} />
            打开一页纸
          </button>
        ) : null}
      </div>
      {meta.fallbackReason ? <div className="fallback-note">{meta.fallbackReason}</div> : null}
    </>
  );
}

export default function ChatMessage({
  message,
  role,
  approval,
  onOpenSystem,
  onOpenTrace,
  onOpenSummary,
  onLocateApproval,
  onOpenApproval,
}) {
  if (message.role === "user") {
    return (
      <MessageFrame message={message} role={role}>
        <div className="user-bubble">{message.text}</div>
        <time className="user-time">{message.time}</time>
      </MessageFrame>
    );
  }

  return (
    <MessageFrame message={message} role={role}>
      {message.kind === "intro" ? <Intro role={role} /> : null}
      {message.kind === "analysis" ? (
        <Analysis
          message={message}
          approval={approval}
          onOpenSystem={onOpenSystem}
          onOpenTrace={onOpenTrace}
          onOpenSummary={onOpenSummary}
          onLocateApproval={onLocateApproval}
        />
      ) : null}
      {message.kind === "confirm" ? (
        <Confirm
          approval={approval}
          role={role}
          onLocateApproval={onLocateApproval}
          onOpenApproval={onOpenApproval}
        />
      ) : null}
      {message.kind === "agent" ? (
        <AgentAnswer message={message} onOpenTrace={onOpenTrace} onOpenSummary={onOpenSummary} />
      ) : null}
      {message.kind === "error" ? (
        <div className="error-answer">
          <AlertTriangle size={15} />
          <div>
            <strong>这次没有连上 Agent</strong>
            <p>{message.text}</p>
          </div>
        </div>
      ) : null}
    </MessageFrame>
  );
}
