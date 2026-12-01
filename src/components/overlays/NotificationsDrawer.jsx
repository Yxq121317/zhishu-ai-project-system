import React from "react";
import {
  ArrowUpRight,
  Bell,
  CircleAlert,
  Inbox,
  RefreshCw,
  Timer,
} from "lucide-react";
import { DrawerHead, DrawerShell } from "./OverlayShell.jsx";
import { SystemLogo, cx } from "../../lib/ui.jsx";

export default function NotificationsDrawer({
  approvals,
  onClose,
  onOpenApproval,
  onOpenSystem,
  onOpenTrace,
}) {
  const pending = approvals.filter((item) => item.status === "pending");

  return (
    <DrawerShell onClose={onClose} className="notifications-drawer" label="通知与异常">
      <DrawerHead eyebrow="跨系统信号" title="通知与异常" onClose={onClose}>
        <p className="drawer-subtitle">只聚合与你角色相关的变化 · 已按影响排序</p>
      </DrawerHead>

      <div className="drawer-body">
        <div className="notification-summary">
          <span><Bell size={13} /> 3 条未读</span>
          <span><CircleAlert size={13} /> 2 个异常</span>
        </div>

        <div className="notification-list">
          <button
            className="notification-item is-urgent"
            onClick={() => {
              onClose();
              onOpenApproval(pending[0]?.id);
            }}
          >
            <span className="notification-icon"><Inbox size={16} /></span>
            <div>
              <div className="notification-title">
                <strong>上线窗口变更等待你拍板</strong>
                <span className="notification-time">18 分钟前</span>
              </div>
              <p>PRJ-2026-031 · 需在 42 分钟内处理，否则影响本周上线。</p>
              <span className="notification-action">去审批 <ArrowUpRight size={12} /></span>
            </div>
          </button>

          <button
            className="notification-item"
            onClick={() => {
              onClose();
              onOpenTrace();
            }}
          >
            <span className="notification-icon is-amber"><RefreshCw size={16} /></span>
            <div>
              <div className="notification-title">
                <strong>MES 首调超时，已自动恢复</strong>
                <span className="notification-time">21:16</span>
              </div>
              <p>mes.delivery_task.read 重试 1 次后成功，现场联调数据完整。</p>
              <span className="notification-action">查看链路 <ArrowUpRight size={12} /></span>
            </div>
          </button>

          <button
            className="notification-item"
            onClick={() => {
              onClose();
              onOpenSystem("WMS");
            }}
          >
            <span className="notification-icon is-blue"><SystemLogo code="WMS" size="xs" /></span>
            <div>
              <div className="notification-title">
                <strong>EdgeBox-X1 低于安全库存</strong>
                <span className="notification-time">21:16</span>
              </div>
              <p>可用 0，缺口 25 台，预计 11-26 到货；建议锁定首批给 031 核心站点。</p>
              <span className="notification-action">打开 WMS <ArrowUpRight size={12} /></span>
            </div>
          </button>

          <div className="notification-item is-muted">
            <span className="notification-icon is-mint"><Timer size={16} /></span>
            <div>
              <div className="notification-title">
                <strong>BI 增量同步中</strong>
                <span className="notification-time">刚刚</span>
              </div>
              <p>交付达成率看板正在更新，预计 30 秒后完成，不影响当前判断。</p>
            </div>
          </div>
        </div>

        <div className="notification-note">
          所有通知均由字段变化或审批状态触发，不包含营销消息。
        </div>
      </div>
    </DrawerShell>
  );
}
