import React from "react";
import {
  Check,
  Copy,
  Database,
  Download,
  RefreshCw,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { DrawerHead, DrawerShell } from "./OverlayShell.jsx";
import { StatusDot, SystemLogo, cx } from "../../lib/ui.jsx";

export default function TraceDrawer({ traces, onClose, onToast }) {
  const total = traces.reduce((sum, trace) => sum + (trace.latency ?? 0), 0);
  const max = Math.max(...traces.map((trace) => trace.latency ?? 0), 1);

  const exportPayload = () => {
    const payload = {
      session: "DYA-0921",
      exportedAt: new Date().toISOString(),
      policy: "read-only by default; writes require human approval",
      traces,
    };
    const text = JSON.stringify(payload, null, 2);
    navigator.clipboard
      ?.writeText(text)
      .then(() => onToast?.("已复制审计 JSON", "包含本次会话的 3 次系统调用与 request_id。", "success"))
      .catch(() => onToast?.("复制失败", "请检查浏览器剪贴板权限。", "warning"));
  };

  const download = () => {
    const blob = new Blob([JSON.stringify({ session: "DYA-0921", traces }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "zhishu-audit-DYA-0921.json";
    link.click();
    URL.revokeObjectURL(url);
    onToast?.("审计日志已导出", "JSON 文件已开始下载。", "success");
  };

  return (
    <DrawerShell onClose={onClose} className="trace-drawer" label="完整执行链路">
      <DrawerHead eyebrow="可追溯 · 字段级脱敏" title="完整执行链路" onClose={onClose}>
        <p className="drawer-subtitle">
          会话 #DYA-0921 · 3 个系统 · {traces.length} 次调用 · 总耗时 {(total / 1000).toFixed(2)}s
        </p>
      </DrawerHead>

      <div className="drawer-body">
        <div className="trace-overview">
          <div>
            <span>总耗时</span>
            <strong>{(total / 1000).toFixed(2)}<em>s</em></strong>
          </div>
          <div>
            <span>调用系统</span>
            <strong>{new Set(traces.map((trace) => trace.system)).size}</strong>
          </div>
          <div>
            <span>重试</span>
            <strong className="is-warn">{traces.filter((trace) => trace.retry).length}</strong>
          </div>
          <div>
            <span>写操作</span>
            <strong>0</strong>
          </div>
        </div>

        <div className="waterfall">
          <div className="waterfall-head">
            <span>调用时间线</span>
            <span>按耗时缩放</span>
          </div>
          {traces.map((trace) => (
            <div className="waterfall-row" key={trace.id}>
              <span className="waterfall-index">{trace.index}</span>
              <SystemLogo code={trace.system} size="xs" />
              <div className="waterfall-main">
                <div className="waterfall-label">
                  <code>{trace.action}</code>
                  <span>{trace.latency}ms</span>
                </div>
                <div className="waterfall-track">
                  <i
                    className={cx(`is-${trace.status}`)}
                    style={{ width: `${Math.max(8, ((trace.latency ?? 0) / max) * 100)}%` }}
                  />
                </div>
              </div>
              <StatusDot status={trace.status} />
            </div>
          ))}
        </div>

        <div className="trace-ledger">
          {traces.map((trace) => (
            <section className="ledger-card" key={trace.id}>
              <div className="ledger-head">
                <div>
                  <SystemLogo code={trace.system} size="sm" />
                  <div>
                    <code>{trace.action}</code>
                    <strong>{trace.title}</strong>
                  </div>
                </div>
                <span className={cx("trace-status", `is-${trace.status}`)}>
                  {trace.status === "warn" ? (trace.retry ? "重试成功" : "需注意") : "OK"}
                </span>
              </div>
              <p>{trace.detail}</p>
              <div className="ledger-meta">
                <span><Timer size={11} /> {trace.meta}</span>
                <span><Database size={11} /> {trace.records ?? 1} 条记录</span>
                <span><ShieldCheck size={11} /> {trace.requestId}</span>
              </div>
              <details>
                <summary>查看请求与响应元数据</summary>
                <pre>
{JSON.stringify(
  {
    request_id: trace.requestId,
    system: trace.system,
    action: trace.action,
    status: trace.status,
    latency_ms: trace.latency,
    records: trace.records,
    redacted: ["cost", "salary", "personal_phone"],
    write: false,
  },
  null,
  2,
)}
                </pre>
              </details>
            </section>
          ))}
        </div>

        <div className="trace-note">
          <RefreshCw size={13} />
          <p>
            PLM 返回模型评测 18/20；MES 首次调用超时 1 次，已自动重试；WMS 返回 EdgeBox-X1 缺口 25 台。所有读取都经过字段裁剪，
            未授权字段没有进入模型上下文。
          </p>
        </div>
      </div>

      <div className="drawer-foot">
        <button className="ghost-button" onClick={exportPayload}>
          <Copy size={14} />
          复制 JSON
        </button>
        <button className="primary-button" onClick={download}>
          <Download size={14} />
          导出审计日志
        </button>
      </div>
    </DrawerShell>
  );
}
