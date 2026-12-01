import React, { useEffect, useState } from "react";
import {
  Bell,
  Menu,
  PanelRight,
  RefreshCw,
  Search,
} from "lucide-react";
import { cx } from "../lib/ui.jsx";

const VIEW_COPY = {
  desk: { crumb: "决策台", title: "项目上线" },
  approvals: { crumb: "审批中心", title: "所有待办，一处拍板" },
  systems: { crumb: "系统地图", title: "9 个系统，1 个入口" },
};

export default function MainHeader({
  view,
  role,
  syncing,
  lastSync,
  onSync,
  onPalette,
  onNotifications,
  onMenu,
  onOpenRail,
}) {
  const [, setTick] = useState(0);
  const copy = VIEW_COPY[view] ?? VIEW_COPY.desk;

  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 10_000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.floor((Date.now() - lastSync.getTime()) / 1000));
  const syncLabel = syncing
    ? "正在同步…"
    : seconds < 12
      ? "刚刚同步"
      : seconds < 60
        ? `${seconds} 秒前同步`
        : `${Math.floor(seconds / 60)} 分钟前同步`;

  return (
    <header className="main-header">
      <div className="header-left">
        <button className="icon-button mobile-menu" onClick={onMenu} aria-label="打开导航">
          <Menu size={19} />
        </button>
        <div className="header-title">
          <div className="header-crumb">
            <span className="live-dot" />
            <span>{role.label}</span>
            <span className="crumb-slash">/</span>
            <span>{copy.crumb}</span>
          </div>
          <h1>{copy.title}</h1>
        </div>
      </div>

      <div className="header-actions">
        <button className={cx("sync-chip", syncing && "is-loading")} onClick={onSync}>
          <RefreshCw size={13} />
          <span>{syncLabel}</span>
        </button>
        <button className="icon-button search-button" onClick={onPalette} aria-label="搜索与快捷操作">
          <Search size={17} />
          <kbd>Ctrl K</kbd>
        </button>
        <button className="icon-button has-indicator" onClick={onNotifications} aria-label="通知与异常">
          <Bell size={17} />
          <i />
        </button>
        <button className="icon-button rail-toggle" onClick={onOpenRail} aria-label="打开执行轨迹">
          <PanelRight size={17} />
        </button>
        <span className="avatar" title={`${role.name} · ${role.label}`}>
          {role.initial}
        </span>
      </div>
    </header>
  );
}
