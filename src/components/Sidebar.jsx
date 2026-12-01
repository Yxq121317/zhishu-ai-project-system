import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronDown,
  ChevronRight,
  Inbox,
  Layers3,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  X,
} from "lucide-react";
import { ROLE_OPTIONS, SYSTEMS } from "../../shared/data.js";
import { BrandMark, SystemLogo, cx } from "../lib/ui.jsx";

const LAYERS = ["产品数据层", "交易与执行层", "经营与客户层"];

const NAV = [
  { id: "desk", label: "决策台", icon: LayoutDashboard },
  { id: "approvals", label: "审批中心", icon: Inbox },
  { id: "systems", label: "系统地图", icon: Layers3 },
];

export default function Sidebar({
  view,
  role,
  pendingCount,
  systems,
  agentInfo,
  open,
  onClose,
  onNavigate,
  onRoleChange,
  onNewSession,
  onOpenSystem,
  onOpenTrace,
}) {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0, width: 0 });
  const roleRef = useRef(null);
  const menuRef = useRef(null);
  const reachable = systems.filter((item) => item.status !== "syncing").length;
  const writable = systems.filter((item) => item.permission === "write").length;

  const placeMenu = () => {
    const rect = roleRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMenuPosition({
      top: Math.min(rect.bottom + 7, window.innerHeight - 314),
      left: Math.max(10, rect.left),
      width: rect.width,
    });
  };

  const toggleRoleMenu = () => {
    if (!roleMenuOpen) placeMenu();
    setRoleMenuOpen((value) => !value);
  };

  useEffect(() => {
    if (!roleMenuOpen) return undefined;
    const onPointerDown = (event) => {
      if (roleRef.current?.contains(event.target)) return;
      if (menuRef.current?.contains(event.target)) return;
      setRoleMenuOpen(false);
    };
    const onViewportChange = () => placeMenu();
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [roleMenuOpen]);

  const selectRole = (nextRoleId) => {
    onRoleChange(nextRoleId);
    setRoleMenuOpen(false);
  };

  return (
    <aside className={cx("sidebar", open && "is-open")} aria-label="主导航">
      <div className="sidebar-head">
        <div className="brand">
          <BrandMark size={36} />
          <div className="brand-copy">
            <strong>智枢</strong>
            <span>AI 项目集成系统</span>
          </div>
        </div>
        <button className="icon-button sidebar-close" onClick={onClose} aria-label="关闭导航">
          <X size={18} />
        </button>
      </div>

      <div className="sidebar-scroll">
        <div className="workspace-card" ref={roleRef}>
          <button
            type="button"
            className="role-switch"
            onClick={toggleRoleMenu}
            aria-expanded={roleMenuOpen}
            aria-haspopup="listbox"
            aria-controls="role-switch-menu"
          >
            <span className="role-avatar">{role.initial}</span>
            <span className="role-copy">
              <small>当前管理员 · 可切换</small>
              <strong>{role.label}</strong>
              <em>{role.sub}</em>
            </span>
            <span className="role-switch-action">切换</span>
            <ChevronDown size={16} className={cx("role-chevron", roleMenuOpen && "is-open")} />
          </button>
          {roleMenuOpen
            ? createPortal(
                <div
                  ref={menuRef}
                  id="role-switch-menu"
                  className="role-menu is-portal"
                  style={menuPosition}
                  role="listbox"
                  aria-label="切换管理员视角"
                >
                  <div className="role-menu-head">切换管理员视角</div>
                  {ROLE_OPTIONS.map((option) => (
                    <button
                      type="button"
                      key={option.id}
                      className={cx("role-option", option.id === role.id && "is-active")}
                      onClick={() => selectRole(option.id)}
                      role="option"
                      aria-selected={option.id === role.id}
                    >
                      <span className="role-option-avatar">{option.initial}</span>
                      <span>
                        <strong>{option.label}</strong>
                        <small>{option.hint}</small>
                      </span>
                      {option.id === role.id ? <span className="role-check">当前</span> : null}
                    </button>
                  ))}
                </div>,
                document.body,
              )
            : null}
        </div>

        <button className="new-session" onClick={onNewSession}>
          <Plus size={16} />
          <span>新建决策</span>
          <kbd>N</kbd>
        </button>

        <nav className="main-nav" aria-label="工作空间">
          <div className="nav-label">工作空间</div>
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={cx("nav-item", view === item.id && "is-active")}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.label}</span>
                {item.id === "approvals" && pendingCount > 0 ? (
                  <em className="nav-count">{pendingCount}</em>
                ) : null}
                {item.id === "systems" ? <em className="nav-count is-quiet">{systems.length}</em> : null}
              </button>
            );
          })}
        </nav>

        <div className="side-systems">
          <div className="side-section-head">
            <span>已连接系统</span>
            <button onClick={() => onNavigate("systems")}>
              {reachable} / {systems.length}
              <ChevronRight size={13} />
            </button>
          </div>

          {LAYERS.map((layer) => (
            <div className="system-group" key={layer}>
              <div className="system-layer">
                <span>{layer}</span>
                <i />
              </div>
              {systems
                .filter((item) => item.layer === layer)
                .map((system) => (
                  <button
                    className="system-row"
                    key={system.code}
                    onClick={() => onOpenSystem(system.code)}
                    title={`${system.code} · ${system.name} · ${system.permission === "write" ? "可写" : "只读"}`}
                  >
                    <SystemLogo code={system.code} size="sm" muted={system.status === "syncing"} />
                    <span className="system-row-copy">
                      <strong>{system.code}</strong>
                      <small>{system.name}</small>
                    </span>
                    <span className={cx("system-health", `is-${system.status}`)} />
                    <span className={cx("permission-pill", system.permission === "write" && "is-write")}>
                      {system.permission === "write" ? "写" : "读"}
                    </span>
                  </button>
                ))}
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-foot">
        <div className="agent-mini">
          <span className={cx("live-dot", agentInfo.mode === "deepagents" && "is-strong")} />
          <span>DeepAgents</span>
          <em>
            {agentInfo.mode === "deepagents"
              ? "在线"
              : agentInfo.mode === "demo"
                ? "演示回退"
                : agentInfo.mode === "checking"
                  ? "连接中"
                  : "本地"}
          </em>
        </div>
        <button className="audit-link" onClick={onOpenTrace}>
          <ShieldCheck size={13} />
          本会话 {9 + writable} 次调用 · 全程审计
        </button>
      </div>
    </aside>
  );
}
