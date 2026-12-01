import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import { ModalShell } from "./OverlayShell.jsx";
import { cx } from "../../lib/ui.jsx";

function getSaga(approval) {
  if (approval.type === "purchase") {
    return [
      { key: "po", label: "更新采购单加急标记", detail: `${approval.order} · 预计 ${approval.newDateLabel} 到货` },
      { key: "oa", label: "创建 OA 审批单", detail: "采购加急 · 财务会签" },
      { key: "notify", label: "通知计划与仓库", detail: "企业微信 · 齐套协作群" },
    ];
  }
  if (approval.type === "price") {
    return [
      { key: "quote", label: "写入价格例外", detail: `${approval.order} · ${approval.newDateLabel}` },
      { key: "oa", label: "创建 OA 审批单", detail: "价格例外 · 销售总监会签" },
      { key: "notify", label: "通知财务与销售", detail: "企业微信 · 报价协作群" },
    ];
  }
  if (approval.type === "quality") {
    return [
      { key: "quality", label: "记录验收让步结论", detail: `${approval.order} · ${approval.qty} ${approval.qtyUnit ?? "项"}` },
      { key: "oa", label: "创建 OA 审批单", detail: "验收让步 · 交付质量会签" },
      { key: "notify", label: "通知交付与客户成功", detail: "企业微信 · 验收协作群" },
    ];
  }
  return [
    { key: "erp", label: "更新 ERP 上线日期", detail: "写入项目计划并刷新上线里程碑" },
    { key: "oa", label: "创建 OA 审批单", detail: "上线变更 · 项目与质量会签" },
    { key: "notify", label: "通知项目与客户成功", detail: "企业微信 · 上线协作群" },
  ];
}

export default function ApproveModal({ approval, onClose, onSubmit, onOpenApproval, onToast }) {
  const [phase, setPhase] = useState("review");
  const [step, setStep] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const timers = useRef([]);
  const saga = getSaga(approval);
  const isDelivery = approval.type === "delivery";
  const progress = { 1: 22, 2: 56, 3: 82, 4: 100 }[step] ?? 0;

  useEffect(() => {
    if (phase !== "processing") return undefined;
    const first = setTimeout(() => setStep(2), 620);
    const second = setTimeout(() => setStep(3), 1240);
    timers.current = [first, second];
    return () => {
      clearTimeout(first);
      clearTimeout(second);
    };
  }, [phase]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    [],
  );

  const confirm = async () => {
    if (!confirmed) return;
    setPhase("processing");
    setStep(1);
    setError("");
    try {
      const [data] = await Promise.all([
        onSubmit({
          approvalId: approval.id,
          order: approval.order,
          type: approval.type,
          title: approval.title,
          newDate: approval.newDate,
          reason: approval.reason,
          idempotencyKey: `${approval.id}:${approval.newDate}:${approval.qty}`,
        }),
        new Promise((resolve) => setTimeout(resolve, 2100)),
      ]);
      timers.current.forEach(clearTimeout);
      setResult(data);
      setStep(4);
      setPhase("success");
      onToast?.(
        "审批已提交",
        `${data.oaId} 已创建，ERP 上线日已更新为 ${approval.newDateLabel}。`,
        "success",
      );
    } catch (submitError) {
      timers.current.forEach(clearTimeout);
      setError(submitError.message || "提交失败，请稍后重试。");
      setPhase("review");
    }
  };

  return (
    <ModalShell onClose={phase === "processing" ? () => {} : onClose} className="approve-modal" label="提交上线变更">
      <div className="modal-head">
        <div>
          <span className="modal-eyebrow">
            <ShieldCheck size={13} />
            {phase === "success" ? "已完成" : "写操作 · 人工确认"}
          </span>
          <h2>
            {phase === "success"
              ? "变更已提交，链路正在收口"
              : phase === "processing"
                ? "正在执行跨系统变更"
                : isDelivery
                  ? `确认把上线日改到 ${approval.newDateLabel}？`
                  : `确认提交「${approval.shortTitle}」？`}
          </h2>
        </div>
        {phase !== "processing" ? (
          <button className="icon-button" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        ) : null}
      </div>

      {phase === "review" ? (
        <>
          <div className="modal-body">
            <div className="review-order">
              <div className="review-order-main">
                <span>项目</span>
                <strong>{approval.order}</strong>
                <small>
                  {approval.customer} · {approval.qty} {approval.qtyUnit ?? "项"} · 发起人 {approval.requester}
                </small>
              </div>
              <div className="review-date-change">
                <span>
                  <small>原上线日</small>
                  <b>{approval.oldDateLabel}</b>
                </span>
                <ArrowRight size={14} />
                <span className="is-new">
                  <small>新上线日</small>
                  <b>{approval.newDateLabel}</b>
                  <em>{approval.delta}</em>
                </span>
              </div>
            </div>

            <div className="review-block">
              <span className="review-label">变更原因</span>
              <p>{approval.reason}</p>
            </div>

            <div className="review-block">
              <span className="review-label">提交后将自动执行</span>
              <div className="saga-preview-list">
                {saga.map((item, index) => (
                  <div className="saga-preview-item" key={item.key}>
                    <span className="saga-index">{index + 1}</span>
                    <div>
                      <strong>{item.label}</strong>
                      <small>{item.detail}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="warning-box">
              <CircleAlert size={15} />
              <p>
                {isDelivery
                  ? `这是写操作。ERP 上线日一经提交会立即生效；若 OA 创建失败，系统会自动把项目上线日回滚到 ${approval.oldDateLabel}。客户不会收到自动通知，客户成功团队会收到内部提醒。`
                  : `这是写操作。提交后会立即写入业务系统并创建 OA 审批；任一步失败，系统会自动逆向补偿。`}
              </p>
            </div>

            <label className="confirm-check">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
              />
              <span>
                {isDelivery
                  ? "我已确认客户接受新的上线日期，并了解变更会立即写入 ERP。"
                  : "我已核对审批信息，并了解提交后会立即写入业务系统。"}
              </span>
            </label>

            {error ? (
              <div className="form-error">
                <CircleAlert size={14} />
                {error}
              </div>
            ) : null}
          </div>

          <div className="modal-foot">
            <button className="ghost-button" onClick={onClose}>
              取消
            </button>
            <button className="primary-button" disabled={!confirmed} onClick={confirm}>
              <ShieldCheck size={14} />
              确认提交
            </button>
          </div>
        </>
      ) : null}

      {phase === "processing" ? (
        <div className="modal-body processing-body" aria-live="polite">
          <div className="processing-orb">
            <Loader2 size={22} className="spin" />
          </div>
          <p className="processing-copy">正在按 saga 顺序执行，请勿关闭窗口。</p>

          <div className="approval-progress">
            <div className="approval-progress-head">
              <span>执行进度</span>
              <b>{progress}%</b>
            </div>
            <div
              className="approval-progress-track"
              role="progressbar"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-valuenow={progress}
              aria-label="审批执行进度"
            >
              <i style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="saga-progress">
            {saga.map((item, index) => {
              const number = index + 1;
              const state = step > number ? "done" : step === number ? "active" : "pending";
              return (
                <div className={cx("saga-progress-step", `is-${state}`)} key={item.key}>
                  <span className="saga-progress-node">
                    {state === "done" ? <Check size={12} /> : state === "active" ? <Loader2 size={12} className="spin" /> : number}
                  </span>
                  <div>
                    <strong>{item.label}</strong>
                    <small>{state === "done" ? "已完成" : state === "active" ? "执行中…" : "等待执行"}</small>
                  </div>
                  <span className="saga-progress-code">{item.key.toUpperCase()}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {phase === "success" && result ? (
        <>
          <div className="modal-body success-body">
            <div className="success-orb">
              <CheckCircle2 size={28} />
            </div>
            <h3>{isDelivery ? "上线日已更新，审批单已创建" : "审批已提交，回执已收到"}</h3>
            <p>
              {isDelivery
                ? `${approval.order} 的项目上线日已从 ${approval.oldDateLabel} 改为 ${approval.newDateLabel}。ERP 与 OA 已完成双向回执。`
                : `${approval.order} 的「${approval.shortTitle}」已写入业务系统，OA 审批单已同步创建。`}
            </p>
            <div className="success-receipt">
              <div>
                <span>OA 审批单</span>
                <code>{result.oaId}</code>
              </div>
              <div>
                <span>执行耗时</span>
                <strong>2.1s</strong>
              </div>
              <div>
                <span>回滚状态</span>
                <strong className="is-safe">无需回滚</strong>
              </div>
            </div>
            <div className="success-steps">
              {result.saga?.map((item) => (
                <span key={item.key}>
                  <Check size={11} />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
          <div className="modal-foot">
            <button
              className="ghost-button"
              onClick={() => {
                onClose();
                onOpenApproval(approval.id);
              }}
            >
              查看审批单
            </button>
            <button className="primary-button" onClick={onClose}>
              完成
            </button>
          </div>
        </>
      ) : null}
    </ModalShell>
  );
}
