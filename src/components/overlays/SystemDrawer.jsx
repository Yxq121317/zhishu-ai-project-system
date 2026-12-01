import React from "react";
import {
  ArrowUpRight,
  CalendarClock,
  Database,
  LockKeyhole,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { DrawerHead, DrawerShell } from "./OverlayShell.jsx";
import { SystemLogo, cx } from "../../lib/ui.jsx";

export default function SystemDrawer({ system, traces, onClose, onOpenTrace, onSendPrompt }) {
  if (!system) return null;
  const ownTraces = traces.filter((trace) => trace.system === system.code);
  const writable = system.permission === "write";

  return (
    <DrawerShell onClose={onClose} className="system-drawer" label={`${system.code} 系统详情`}>
      <DrawerHead eyebrow={`${system.layer} · ${system.layerIndex}`} title={system.code} onClose={onClose}>
        <p className="drawer-subtitle">{system.name} · {system.en}</p>
      </DrawerHead>

      <div className="drawer-body">
        <div className="system-hero">
          <SystemLogo code={system.code} size="lg" />
          <div>
            <span className={cx("connection-state", system.status === "syncing" ? "is-syncing" : "is-online")}>
              <span className="system-health" />
              {system.status === "syncing" ? "增量同步中" : "连接正常"}
            </span>
            <p>{system.essence}</p>
          </div>
        </div>

        <div className="detail-grid">
          <div>
            <span>接入方式</span>
            <strong>OAuth 2.0</strong>
            <small>企业内网 · API</small>
          </div>
          <div>
            <span>权限</span>
            <strong className={writable ? "is-write" : ""}>{writable ? "读 / 写" : "只读"}</strong>
            <small>{writable ? "写操作需拍板" : "字段级裁剪"}</small>
          </div>
          <div>
            <span>最近同步</span>
            <strong>{system.lastSync}</strong>
            <small>增量拉取</small>
          </div>
          <div>
            <span>今日调用</span>
            <strong>{system.todayCalls} 次</strong>
            <small>0 次失败</small>
          </div>
        </div>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3>Agent 可读对象</h3>
            <span>{system.fields.length} 个字段组</span>
          </div>
          <div className="field-chips is-large">
            {system.fields.map((field) => (
              <span key={field}>{field}</span>
            ))}
          </div>
          <div className="permission-note">
            <LockKeyhole size={13} />
            <span>
              未授权字段不会进入 Agent 上下文。{writable ? "写入动作一律先生成审批卡，由人确认后执行。" : "当前角色只读。"}
            </span>
          </div>
        </section>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3>本次会话调用</h3>
            <button className="text-button" onClick={onOpenTrace}>
              完整链路
              <ArrowUpRight size={12} />
            </button>
          </div>
          <div className="system-trace-list">
            {ownTraces.length ? (
              ownTraces.map((trace) => (
                <div className="system-trace-row" key={trace.id}>
                  <span className="trace-mini-icon">
                    <Database size={13} />
                  </span>
                  <div>
                    <code>{trace.action}</code>
                    <strong>{trace.title}</strong>
                    <small>{trace.detail}</small>
                  </div>
                  <span className={cx("trace-status", `is-${trace.status}`)}>
                    {trace.status === "warn" ? "重试" : "OK"}
                  </span>
                </div>
              ))
            ) : (
              <div className="empty-inline">本次会话尚未直接调用此系统。</div>
            )}
          </div>
        </section>

        <section className="detail-section">
          <div className="detail-section-head">
            <h3>连接健康度</h3>
            <span className="health-good">99.98%</span>
          </div>
          <div className="health-bars" aria-hidden="true">
            {[82, 88, 75, 96, 91, 99, 84, 92, 96, 89, 94, 98].map((value, index) => (
              <i key={index} style={{ height: `${value}%` }} />
            ))}
          </div>
          <div className="health-caption">
            <span>过去 12 次探测</span>
            <span><RefreshCw size={10} /> 自动重试已开启</span>
          </div>
        </section>
      </div>

      <div className="drawer-foot">
        <button className="ghost-button" onClick={onOpenTrace}>
          <ShieldCheck size={14} />
          审计日志
        </button>
        <button
          className="primary-button"
          onClick={() => onSendPrompt(`查一下 ${system.code} 里与 VisionGuard V3.2 上线相关的记录`)}
        >
          <MessageSquare size={14} />
          用一句话查询
          <Sparkles size={12} />
        </button>
      </div>
    </DrawerShell>
  );
}
