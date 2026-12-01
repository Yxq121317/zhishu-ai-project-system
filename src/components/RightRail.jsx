import React, { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SystemLogo, cx } from "../lib/ui.jsx";

function TraceItem({ trace, expanded, onToggle }) {
  return (
    <div className={cx("trace-item", expanded && "is-expanded")}>
      <div className="trace-rail">
        <span className="trace-index">{trace.index}</span>
        <span className={cx("trace-dot", `is-${trace.status}`)} />
      </div>
      <button className="trace-body" onClick={onToggle}>
        <span className="trace-action">
          <SystemLogo code={trace.system} size="xs" />
          <code>{trace.action}</code>
          <span className={cx("trace-status", `is-${trace.status}`)}>
            {trace.status === "warn" ? (trace.retry ? "重试" : "注意") : "OK"}
          </span>
        </span>
        <strong>{trace.title}</strong>
        <span className="trace-detail">{trace.detail}</span>
        <span className="trace-meta">{trace.meta}</span>
      </button>
      {expanded ? (
        <div className="trace-expanded">
          <div>
            <span>request_id</span>
            <code>{trace.requestId}</code>
          </div>
          <div>
            <span>records</span>
            <code>{trace.records ?? "—"}</code>
          </div>
          <div>
            <span>mode</span>
            <code>read_only</code>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ApprovalCard({ approval, role, onApprove, onEdit, onOpenApproval }) {
  if (!approval) {
    return <div className="approval-empty">暂时没有需要你拍板的事项。</div>;
  }

  const submitted = approval.status === "submitted";

  if (submitted) {
    return (
      <div className="approval-card is-success" id="approvalCard">
        <div className="approval-success">
          <span className="success-icon">
            <CheckCircle2 size={20} />
          </span>
          <div>
            <span className="approval-kicker">已提交 · 等待 OA 会签</span>
            <h3>ERP 上线日已更新</h3>
          </div>
        </div>
        <div className="success-grid">
          <div>
            <span>新上线日</span>
            <strong>{approval.newDateLabel}</strong>
          </div>
          <div>
            <span>OA 单号</span>
            <code>{approval.oaId ?? "OA-2026-1182"}</code>
          </div>
        </div>
        <div className="saga-steps">
          <span className="is-done">
            <i>1</i>改 ERP 上线日
          </span>
          <ArrowRight size={12} />
          <span className="is-done">
            <i>2</i>发 OA 审批
          </span>
          <ArrowRight size={12} />
          <span className="is-done">
            <i>3</i>通知相关方
          </span>
        </div>
        <button className="approval-secondary full" onClick={() => onOpenApproval(approval.id)}>
          查看审批单
          <ArrowUpRight size={13} />
        </button>
      </div>
    );
  }

  return (
    <div className="approval-card" id="approvalCard">
      <div className="approval-top">
        <span className="approval-kicker">
          <span className="pulse-ring" />
          {role.writable ? "待你拍板" : "待项目交付拍板"} · {approval.shortTitle}
        </span>
        <span className={cx("priority", `is-${approval.priority}`)}>{approval.priorityLabel}</span>
      </div>

      <div className="approval-title-row">
        <div>
          <h3>{approval.order}</h3>
          <p>
            {approval.customer} · {approval.qty} {approval.qtyUnit ?? "件"} · {approval.requester}
          </p>
        </div>
        <span className="sla">
          <CircleAlert size={12} />
          SLA {approval.sla}
        </span>
      </div>

      <div className="date-shift">
        <div className="date-node">
          <span>原上线日</span>
          <strong className="is-struck">{approval.oldDateLabel}</strong>
        </div>
        <span className="date-arrow">
          <ArrowRight size={14} />
        </span>
        <div className="date-node is-new">
          <span>新上线日</span>
          <strong>{approval.newDateLabel}</strong>
          <em>{approval.delta}</em>
        </div>
      </div>

      <p className="approval-reason">{approval.reason}</p>

      <div className="approval-facts">
        <div>
          <span>缺口</span>
          <strong>
            {approval.shortage} <small>{approval.shortageUnit ?? "EA"}</small>
          </strong>
        </div>
        <div>
          <span>预计到货</span>
          <strong>{approval.eta?.slice(5) ?? "11-26"}</strong>
        </div>
        <div>
          <span>违约风险</span>
          <strong className="is-safe">{approval.amount}</strong>
        </div>
      </div>

      <div className="approval-actions">
        <button
          className="approval-secondary"
          onClick={() => onEdit(approval.id)}
          disabled={!role.writable}
        >
          改一下
        </button>
        <button
          className="approval-primary"
          onClick={() => onApprove(approval.id)}
          disabled={!role.writable}
        >
          <ShieldCheck size={14} />
          确认提交
        </button>
      </div>

      {!role.writable ? (
        <div className="readonly-note">当前为{role.label}视角，提交需切回项目交付。</div>
      ) : null}

      <div className="approval-foot">
        <span className="saga-dot" />
        提交后走 saga：改 ERP 上线日 → 发 OA 审批；任一步失败会逆向补偿。
      </div>
    </div>
  );
}

export default function RightRail({
  traces,
  approval,
  role,
  syncing,
  embedded = false,
  onSync,
  onOpenTrace,
  onApprove,
  onEdit,
  onOpenApproval,
  onOpenSystem,
}) {
  const [expanded, setExpanded] = useState(null);
  const totalLatency = traces.reduce((sum, trace) => sum + (trace.latency ?? 0), 0);
  const retries = traces.filter((trace) => trace.retry).length;

  return (
    <aside className={cx("rail-inner", embedded && "is-embedded")} aria-label="执行轨迹与待办">
      <div className="rail-head">
        <div>
          <span className="rail-eyebrow">
            <span className="live-dot is-strong" />
            执行轨迹
          </span>
          <h2>本次决策链路</h2>
        </div>
        <button
          className={cx("icon-button is-small", syncing && "is-spinning")}
          onClick={onSync}
          aria-label="同步所有系统"
          title="同步所有系统"
        >
          <RefreshCw size={15} />
        </button>
      </div>

      <div className="rail-meta">
        <span>
          <b>8</b> 个连接
        </span>
        <span>
          <b>{traces.length}</b> 次调用
        </span>
        <span>
          <b>{(totalLatency / 1000).toFixed(1)}</b>s
        </span>
        {retries > 0 ? <span className="is-warn">{retries} 次重试</span> : null}
      </div>

      <div className="trace-list">
        {traces.map((trace) => (
          <TraceItem
            key={trace.id}
            trace={trace}
            expanded={expanded === trace.id}
            onToggle={() => setExpanded((value) => (value === trace.id ? null : trace.id))}
          />
        ))}
      </div>

      <button className="trace-more" onClick={onOpenTrace}>
        查看完整链路与字段
        <ArrowUpRight size={13} />
      </button>

      <div className="rail-separator">
        <span>拍板区</span>
        <em>
          <Sparkles size={11} /> 由 4 个系统证据合成
        </em>
      </div>

      <ApprovalCard
        approval={approval}
        role={role}
        onApprove={onApprove}
        onEdit={onEdit}
        onOpenApproval={onOpenApproval}
      />

      <div className="rail-footer">
        <ShieldCheck size={13} />
        <span>只展示你有权限的字段 · 写操作全程审计</span>
      </div>
    </aside>
  );
}
