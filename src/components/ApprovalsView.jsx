import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BadgePercent,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Inbox,
  Search,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Zap,
} from "lucide-react";
import { cx } from "../lib/ui.jsx";

const TYPE_META = {
  delivery: { icon: CalendarClock, label: "上线变更", tone: "mint" },
  purchase: { icon: ShoppingCart, label: "采购加急", tone: "amber" },
  price: { icon: BadgePercent, label: "价格例外", tone: "violet" },
  quality: { icon: ClipboardCheck, label: "质量处置", tone: "blue" },
};

const FILTERS = [
  { id: "all", label: "全部" },
  { id: "high", label: "高风险" },
  { id: "delivery", label: "上线" },
  { id: "purchase", label: "采购" },
  { id: "price", label: "价格" },
];

function statusCopy(approval) {
  if (approval.status === "done") return { label: "已完成", tone: "is-done" };
  if (approval.status === "submitted") return { label: "已提交", tone: "is-submitted" };
  return { label: "待处理", tone: "is-pending" };
}

function ApprovalRow({ approval, onOpen }) {
  const meta = TYPE_META[approval.type] ?? TYPE_META.delivery;
  const Icon = meta.icon;
  const status = statusCopy(approval);

  return (
    <div
      className="approval-row"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(approval.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(approval.id);
        }
      }}
    >
      <span className={cx("approval-type", `is-${meta.tone}`)}>
        <Icon size={18} />
      </span>

      <div className="approval-row-main">
        <div className="approval-row-title">
          <strong>{approval.title}</strong>
          <span className={cx("priority", `is-${approval.priority}`)}>{approval.priorityLabel}</span>
          <span className={cx("row-status", status.tone)}>{status.label}</span>
        </div>
        <p>{approval.reason}</p>
        <div className="approval-row-meta">
          <span>{approval.customer}</span>
          <i />
          <span>{approval.order}</span>
          <i />
          <span>{approval.dept} · {approval.requester}</span>
          <i />
          <span>{approval.amount}</span>
        </div>
      </div>

      <div className="approval-row-side">
        <span className="row-delta">{approval.delta}</span>
        <span className="row-sla">
          <Clock3 size={12} />
          {approval.sla}
        </span>
        <span className="row-open">
          {approval.status === "pending" ? "去处理" : "查看"}
          <ArrowUpRight size={13} />
        </span>
      </div>
    </div>
  );
}

export default function ApprovalsView({ approvals, onOpenApproval }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const pending = approvals.filter((item) => item.status === "pending");
  const high = pending.filter((item) => item.priority === "high");

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return approvals.filter((approval) => {
      const filterMatch =
        filter === "all" ||
        (filter === "high" && approval.priority === "high" && approval.status === "pending") ||
        approval.type === filter ||
        (filter === "delivery" && approval.type === "delivery");
      const queryMatch =
        !normalized ||
        [approval.title, approval.order, approval.customer, approval.requester, approval.reason]
          .join(" ")
          .toLowerCase()
          .includes(normalized);
      return filterMatch && queryMatch;
    });
  }, [approvals, filter, query]);

  return (
    <div className="page-scroll">
      <div className="page-inner">
        <div className="page-intro">
          <div>
            <span className="page-kicker">
              <Inbox size={13} />
              跨系统收件箱
            </span>
            <p>
              来自项目、模型、采购、交付与财务的待办，已经合成相同口径。你只需要在一个地方拍板。
            </p>
          </div>
          <button className="ghost-button" onClick={() => onOpenApproval(pending[0]?.id)}>
            <Sparkles size={14} />
            让 Agent 先给建议
          </button>
        </div>

        <div className="metric-grid">
          <div className="metric-card is-accent">
            <span className="metric-label">待我审批</span>
            <strong>{pending.length}</strong>
            <small>{high.length} 项高风险 · 最早 SLA 42 分钟</small>
            <span className="metric-icon"><Inbox size={17} /></span>
          </div>
          <div className="metric-card">
            <span className="metric-label">今日已处理</span>
            <strong>7</strong>
            <small>平均用时 4 分 12 秒</small>
            <span className="metric-icon"><CheckCircle2 size={17} /></span>
          </div>
          <div className="metric-card">
            <span className="metric-label">自动执行</span>
            <strong>92<em>%</em></strong>
            <small>提交后由 saga 自动回写</small>
            <span className="metric-icon"><Zap size={17} /></span>
          </div>
          <div className="metric-card is-warn">
            <span className="metric-label">阻塞上线</span>
            <strong>{high.length}</strong>
            <small>1 个项目 · 6 个站点受影响</small>
            <span className="metric-icon"><ShieldAlert size={17} /></span>
          </div>
        </div>

        <div className="approvals-panel">
          <div className="panel-toolbar">
            <div className="segmented" role="tablist" aria-label="审批筛选">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  className={cx(filter === item.id && "is-active")}
                  onClick={() => setFilter(item.id)}
                  role="tab"
                  aria-selected={filter === item.id}
                >
                  {item.label}
                  {item.id === "all" ? <em>{approvals.length}</em> : null}
                  {item.id === "high" ? <em>{high.length}</em> : null}
                </button>
              ))}
            </div>

            <label className="panel-search">
              <Search size={14} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索单号、客户、发起人"
                aria-label="搜索审批"
              />
            </label>
          </div>

          <div className="approval-list">
            {visible.map((approval) => (
              <ApprovalRow key={approval.id} approval={approval} onOpen={onOpenApproval} />
            ))}
            {visible.length === 0 ? (
              <div className="empty-state">
                <Search size={20} />
                <strong>没有匹配的审批</strong>
                <span>换个关键词，或切回“全部”。</span>
              </div>
            ) : null}
          </div>
        </div>

        <div className="automation-strip">
          <span className="automation-icon">
            <Zap size={15} />
          </span>
          <div>
            <strong>Agent 建议：先处理上线变更</strong>
            <p>
              PRJ-2026-031 在客户上线窗口内，变更无罚则；先改上线日，再锁定 11-26 EdgeBox-X1 到货，可把影响限制在 2 天。
            </p>
          </div>
          <button className="text-button" onClick={() => onOpenApproval("APR-1182")}>
            查看证据
            <ArrowUpRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
