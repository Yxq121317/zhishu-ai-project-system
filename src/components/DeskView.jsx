import React from "react";
import { ArrowUpRight, CircleAlert, Gauge, ListChecks } from "lucide-react";
import ChatFeed from "./ChatFeed.jsx";
import Composer from "./Composer.jsx";

function PulseBar({ pendingCount, highCount, role, onOpenApprovals }) {
  return (
    <section className="pulse-bar" aria-label="今日决策摘要">
      <div className="pulse-lead">
        <span className="pulse-eyebrow">今日汇总</span>
        <strong>
          {pendingCount} 件事{role.writable ? "等你拍板" : "待拍板"}
          {highCount > 0 ? <i>其中 {highCount} 件高风险</i> : null}
        </strong>
      </div>

      <div className="pulse-metrics">
        <div className="pulse-metric">
          <span className="pulse-metric-icon is-mint">
            <ListChecks size={14} />
          </span>
          <span>
            <b>{pendingCount}</b>
            <small>待审批</small>
          </span>
        </div>
        <div className="pulse-metric">
          <span className="pulse-metric-icon is-amber">
            <CircleAlert size={14} />
          </span>
          <span>
            <b>5</b>
            <small>跨系统异常</small>
          </span>
        </div>
        <div className="pulse-metric">
          <span className="pulse-metric-icon is-blue">
            <Gauge size={14} />
          </span>
          <span>
            <b>
              86.4<em>%</em>
            </b>
            <small>项目准时率</small>
          </span>
        </div>
      </div>

      <button className="pulse-link" onClick={onOpenApprovals}>
        查看全部
        <ArrowUpRight size={14} />
      </button>
    </section>
  );
}

export default function DeskView({
  messages,
  role,
  approval,
  busy,
  scrollSignal,
  agentInfo,
  pendingCount,
  highCount,
  onSend,
  onOpenSystem,
  onOpenTrace,
  onOpenSummary,
  onLocateApproval,
  onOpenApproval,
  onOpenApprovals,
}) {
  return (
    <div className="desk-view">
      <PulseBar
        pendingCount={pendingCount}
        highCount={highCount}
        role={role}
        onOpenApprovals={onOpenApprovals}
      />
      <ChatFeed
        messages={messages}
        role={role}
        approval={approval}
        busy={busy}
        scrollSignal={scrollSignal}
        onOpenSystem={onOpenSystem}
        onOpenTrace={onOpenTrace}
        onOpenSummary={onOpenSummary}
        onLocateApproval={onLocateApproval}
        onOpenApproval={onOpenApproval}
      />
      <Composer role={role} busy={busy} agentInfo={agentInfo} onSubmit={onSend} />
    </div>
  );
}
