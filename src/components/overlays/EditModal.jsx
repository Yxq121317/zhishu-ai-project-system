import React, { useState } from "react";
import { ArrowRight, CalendarDays, X } from "lucide-react";
import { ModalShell } from "./OverlayShell.jsx";
import { cx } from "../../lib/ui.jsx";

function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function EditModal({ approval, onClose, onSave }) {
  const [newDate, setNewDate] = useState(approval.newDate);
  const [reason, setReason] = useState(approval.reason);
  const [error, setError] = useState("");

  const save = () => {
    if (!newDate) {
      setError("请选择新的上线日。");
      return;
    }
    if (reason.trim().length < 6) {
      setError("变更原因至少写 6 个字，审批人需要知道为什么。");
      return;
    }
    const deltaDays = Math.round(
      (new Date(`${newDate}T00:00:00`) - new Date(`${approval.oldDate}T00:00:00`)) / 86400000,
    );
    onSave(approval.id, {
      newDate,
      newDateLabel: newDate.slice(5),
      delta: `${deltaDays >= 0 ? "+" : ""}${deltaDays} 天`,
      reason: reason.trim(),
    });
  };

  return (
    <ModalShell onClose={onClose} className="edit-modal" label="修改上线日草稿">
      <div className="modal-head">
        <div>
          <span className="modal-eyebrow">
            <CalendarDays size={13} />
            草稿编辑 · 尚未写库
          </span>
          <h2>改一下上线日与原因</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="关闭">
          <X size={18} />
        </button>
      </div>

      <div className="modal-body">
        <div className="date-suggestion-row">
          {[0, 1, 2, 3].map((offset) => {
            const value = addDays(approval.oldDate, offset);
            return (
              <button
                key={value}
                className={cx("date-suggestion", newDate === value && "is-active")}
                onClick={() => setNewDate(value)}
              >
                {value.slice(5)}
                <small>{offset === 0 ? "原上线日" : `+${offset} 天`}</small>
              </button>
            );
          })}
        </div>

        <label className="field-label">
          <span>新上线日</span>
          <input
            type="date"
            value={newDate}
            min={approval.oldDate}
            onChange={(event) => setNewDate(event.target.value)}
          />
        </label>

        <div className="edit-date-readout">
          <span>{approval.oldDateLabel}</span>
          <ArrowRight size={14} />
          <strong>{newDate ? newDate.slice(5) : "—"}</strong>
          {newDate ? <em>提交后生效</em> : null}
        </div>

        <label className="field-label">
          <span>变更原因</span>
          <textarea
            rows={4}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="例如：EdgeBox-X1 缺 25 台，预计 11-26 到货；PLM 模型评测剩余 2 项，上线顺延 2 天。"
          />
        </label>

        {error ? <div className="form-error">{error}</div> : null}
        <p className="edit-hint">修改只更新草稿；点击「确认提交」后才会写入 ERP 并创建 OA 审批。</p>
      </div>

      <div className="modal-foot">
        <button className="ghost-button" onClick={onClose}>
          取消
        </button>
        <button className="primary-button" onClick={save}>
          保存草稿
        </button>
      </div>
    </ModalShell>
  );
}
