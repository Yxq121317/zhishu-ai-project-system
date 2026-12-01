import React from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cx } from "../lib/ui.jsx";

const ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  info: Info,
};

export default function Toasts({ toasts, onDismiss }) {
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((toast) => {
        const Icon = ICONS[toast.tone] ?? Info;
        return (
          <div className={cx("toast", `is-${toast.tone ?? "info"}`)} key={toast.id}>
            <span className="toast-icon"><Icon size={16} /></span>
            <div>
              <strong>{toast.title}</strong>
              {toast.detail ? <p>{toast.detail}</p> : null}
            </div>
            <button onClick={() => onDismiss(toast.id)} aria-label="关闭提示">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
