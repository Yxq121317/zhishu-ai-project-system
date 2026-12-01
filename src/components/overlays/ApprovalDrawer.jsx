import React from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Copy,
  FileText,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { DrawerHead, DrawerShell } from "./OverlayShell.jsx";
import { SystemLogo, cx } from "../../lib/ui.jsx";

function executionChain(approval) {
  const write = {
    delivery: { label: "改 ERP 上线日", detail: `${approval.oldDateLabel} → ${approval.newDateLabel} · 写操作`, tag: "ERP" },
    purchase: { label: "更新采购单", detail: `${approval.order} · 加急到 ${approval.newDateLabel}`, tag: "ERP" },
    price: { label: "写入报价例外", detail: `${approval.order} · ${approval.newDateLabel}`, tag: "CRM" },
    quality: { label: "记录验收让步", detail: `${approval.order} · ${approval.qty} ${approval.qtyUnit ?? "项"}`, tag: "MES" },
  }[approval.type] ?? {
    label: "写入业务系统",
    detail: approval.order,
    tag: "System",
  };

  return [
    { ...write, node: "1" },
    {
      label: "发起 OA 审批",
      detail: `${approval.shortTitle} · 自动带证据`,
      tag: "OA",
      node: "2",
    },
    {
      label: "通知相关协作群",
      detail: "企业微信 · 内部提醒",
      tag: "Notify",
      node: "3",
    },
  ];
}

const DELIVERY_EVIDENCE = [
  {
    code: "ERP",
    title: "项目合同待上线",
    detail: "PRJ-2026-031 · 合同 ¥1,260,000 · 承诺 11-25 · 远洋智造",
  },
  {
    code: "PLM",
    title: "模型评测未过门禁",
    detail: "v3.2.1 评测 18/20 · 2 项待签 · 发布门禁未通过",
  },
  {
    code: "MES",
    title: "现场联调进度不足",
    detail: "现场联调 40/60 · 预计 11-26 完成 · 首调超时已重试",
  },
  {
    code: "WMS",
    title: "边缘设备缺口",
    detail: "EdgeBox-X1 缺 25 台 · 库位 A-01-03 · 预计 11-26 到货",
  },
];

function evidenceFor(approval) {
  if (approval.type === "delivery") return DELIVERY_EVIDENCE;
  if (approval.type === "purchase") {
    return [
      { code: "ERP", title: "算力采购申请", detail: `${approval.order} · ${approval.qty} ${approval.qtyUnit ?? "个节点"} · ${approval.customer}` },
      { code: "PLM", title: "模型评测排队", detail: `${approval.shortageItem} 不足 · 最后一轮评测被阻塞` },
      { code: "OA", title: "加急权限校验", detail: "金额在研发负责人授权区间内 · 可走加急通道" },
      { code: "BI", title: "成本影响", detail: `加急费用 ${approval.amount} · 可把评测拉回 11-26` },
    ];
  }
  if (approval.type === "price") {
    return [
      { code: "CRM", title: "客户折扣申请", detail: `${approval.customer} · 战略客户 · ${approval.qty} ${approval.qtyUnit ?? "个站点"}` },
      { code: "ERP", title: "报价与毛利边界", detail: `${approval.order} · 合同额 ${approval.amount} · 毛利率 23.6%` },
      { code: "OA", title: "价格授权区间", detail: "8.5% 在年度授权折扣内 · 需商务负责人会签" },
      { code: "BI", title: "收入影响", detail: "毛利减少 ¥107,100 · 不影响本季回款预测" },
    ];
  }
  return [
    { code: "MES", title: "验收记录", detail: `${approval.order} · ${approval.qty} ${approval.qtyUnit ?? "项缺陷"} · 非阻断问题` },
    { code: "WMS", title: "交付批次", detail: `${approval.shortageItem} 已隔离 · 不影响其他站点` },
    { code: "OA", title: "让步接收规则", detail: "不影响上线与核心功能 · 需交付质量会签" },
    { code: "CRM", title: "客户影响", detail: `${approval.customer} · 上线窗口内 · 无额外罚则` },
  ];
}

export default function ApprovalDrawer({
  approval,
  role,
  onClose,
  onApprove,
  onEdit,
  onToast,
}) {
  if (!approval) return null;
  const completed = approval.status === "submitted" || approval.status === "done";

  return (
    <DrawerShell onClose={onClose} className="approval-drawer" label="审批详情">
      <DrawerHead eyebrow={`${approval.dept} · ${approval.requester}`} title={approval.title} onClose={onClose}>
        <p className="drawer-subtitle">
          {approval.customer} · {approval.qty} {approval.qtyUnit ?? "项"} · SLA {approval.sla}
        </p>
      </DrawerHead>

      <div className="drawer-body">
        <div className={cx("approval-status-banner", completed ? "is-done" : "is-pending")}>
          <span className="banner-icon">
            {completed ? <CheckCircle2 size={19} /> : <CalendarClock size={19} />}
          </span>
          <div>
            <strong>{completed ? "已完成审批与回写" : "等待你拍板"}</strong>
            <p>
              {completed
                ? `OA 单 ${approval.oaId ?? "OA-2026-1182"} 已创建，ERP 上线日已同步。`
                : "提交后会更新 ERP 项目上线日，并创建 OA 审批单。"}
            </p>
          </div>
          <span className={cx("priority", `is-${approval.priority}`)}>{approval.priorityLabel}</span>
        </div>

        <div className="drawer-date-change">
          <div>
            <span>原上线日</span>
            <strong className="is-struck">{approval.oldDateLabel}</strong>
          </div>
          <span className="drawer-date-arrow">
            <ArrowRight size={15} />
          </span>
          <div className="is-new">
            <span>新上线日</span>
            <strong>{approval.newDateLabel}</strong>
            <em>{approval.delta}</em>
          </div>
        </div>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3>Agent 为什么把它送到这里</h3>
            <span className="ai-chip">
              <Sparkles size={11} />
              自动合成
            </span>
          </div>
          <p className="drawer-copy">{approval.reason}</p>
          <div className="impact-grid">
            <div>
              <span>影响项目</span>
              <strong>{approval.qty} {approval.qtyUnit ?? "项"}</strong>
            </div>
            <div>
              <span>设备缺口</span>
              <strong>{approval.shortage} {approval.shortageUnit ?? "台"}</strong>
            </div>
            <div>
              <span>预计到货</span>
              <strong>{approval.eta?.slice(5)}</strong>
            </div>
            <div>
              <span>客户风险</span>
              <strong className="is-safe">{approval.amount}</strong>
            </div>
          </div>
        </section>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3>跨系统证据</h3>
            <span>4 条 · 权限已裁剪</span>
          </div>
          <div className="evidence-drawer-list">
            {evidenceFor(approval).map((item) => (
              <div className="evidence-drawer-row" key={item.code}>
                <SystemLogo code={item.code} size="sm" />
                <div>
                  <span>{item.code}</span>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </div>
                <CheckCircle2 size={14} className="is-muted-check" />
              </div>
            ))}
          </div>
        </section>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3>提交后执行链</h3>
            <span>saga · 可回滚</span>
          </div>
          <div className="execution-chain">
            {executionChain(approval).map((step) => (
              <div className="execution-step" key={step.node}>
                <span className={cx("execution-node", step.node === "1" && "is-done")}>{step.node}</span>
                <div><strong>{step.label}</strong><small>{step.detail}</small></div>
                <span className="execution-tag">{step.tag}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3>审批信息</h3>
            <button
              className="text-button"
              onClick={() => {
                navigator.clipboard?.writeText(approval.id);
                onToast?.("已复制审批号", approval.id, "success");
              }}
            >
              <Copy size={12} />
              {approval.id}
            </button>
          </div>
          <div className="audit-list">
            <div>
              <UserRound size={13} />
              <span>发起人</span>
              <strong>{approval.requester} · {approval.dept}</strong>
            </div>
            <div>
              <Clock3 size={13} />
              <span>进入队列</span>
              <strong>今天 21:16 · 已等待 18 分钟</strong>
            </div>
            <div>
              <FileText size={13} />
              <span>依据</span>
              <strong>ERP 项目 / PLM 版本 / MES 交付 / WMS 资源 / CRM 条款</strong>
            </div>
          </div>
        </section>

        {!role.writable && !completed ? (
          <div className="permission-note is-large">
            <ShieldCheck size={13} />
            当前为{role.label}视角，仅项目交付可提交写操作。你仍可以查看全部证据。
          </div>
        ) : null}
      </div>

      <div className="drawer-foot">
        {!completed ? (
          <>
            <button className="ghost-button" onClick={() => onEdit(approval.id)} disabled={!role.writable}>
              改一下
            </button>
            <button className="primary-button" onClick={() => onApprove(approval.id)} disabled={!role.writable}>
              <ShieldCheck size={14} />
              去拍板
            </button>
          </>
        ) : (
          <button className="primary-button full" onClick={onClose}>
            完成
          </button>
        )}
      </div>
    </DrawerShell>
  );
}
