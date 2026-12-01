import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CornerDownLeft,
  FileText,
  Inbox,
  Layers3,
  LayoutDashboard,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ModalShell } from "./OverlayShell.jsx";
import { SystemLogo, cx } from "../../lib/ui.jsx";

export default function CommandPalette({ systems, onClose, onAction }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);

  const items = useMemo(() => {
    const base = [
      {
        id: "approvals",
        label: "去审批中心",
        hint: "3 件待办 · 1 件高风险",
        icon: Inbox,
        action: { type: "view", view: "approvals" },
        group: "跳转",
      },
      {
        id: "systems",
        label: "查看系统地图",
        hint: "9 个系统 · 8 个可达",
        icon: Layers3,
        action: { type: "view", view: "systems" },
        group: "跳转",
      },
      {
        id: "trace",
        label: "打开完整执行链路",
        hint: "查看 request_id 与耗时",
        icon: ShieldCheck,
        action: { type: "trace" },
        group: "动作",
      },
      {
        id: "sync",
        label: "同步全部系统",
        hint: "拉取最新字段",
        icon: RefreshCw,
        action: { type: "sync" },
        group: "动作",
      },
      {
        id: "summary",
        label: "生成领导一页纸",
        hint: "交付风险简报 · 可下载",
        icon: FileText,
        action: { type: "summary" },
        group: "动作",
      },
      {
        id: "prompt-delivery",
        label: "VisionGuard V3.2 这周能上线吗？",
        hint: "让 Agent 重新取证",
        icon: Sparkles,
        action: { type: "prompt", text: "VisionGuard V3.2 这周能上线吗？" },
        group: "提问",
      },
      {
        id: "prompt-shortage",
        label: "EdgeBox-X1 还有替代库存吗？",
        hint: "查 WMS 资源与替代设备",
        icon: Sparkles,
        action: { type: "prompt", text: "EdgeBox-X1 还有替代库存吗？" },
        group: "提问",
      },
      {
        id: "prompt-change",
        label: "把 031 的上线日改到 11-28",
        hint: "生成待审批变更卡",
        icon: Sparkles,
        action: { type: "prompt", text: "把 031 的上线日改到 11-28" },
        group: "提问",
      },
      ...systems.map((system) => ({
        id: `system-${system.code}`,
        label: `查看 ${system.code} · ${system.name}`,
        hint: `${system.layer} · ${system.permission === "write" ? "可写" : "只读"}`,
        icon: null,
        code: system.code,
        action: { type: "system", code: system.code },
        group: "系统",
      })),
    ];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return base;
    return base.filter((item) =>
      `${item.label} ${item.hint} ${item.group} ${item.code ?? ""}`.toLowerCase().includes(normalized),
    );
  }, [query, systems]);

  useEffect(() => setSelected(0), [query]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelected((value) => (value + 1) % Math.max(items.length, 1));
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelected((value) => (value - 1 + Math.max(items.length, 1)) % Math.max(items.length, 1));
      }
      if (event.key === "Enter" && items[selected]) {
        event.preventDefault();
        onAction(items[selected].action);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [items, selected, onAction]);

  const groups = ["跳转", "动作", "提问", "系统"];

  return (
    <ModalShell onClose={onClose} className="command-modal" label="命令面板">
      <div className="command-search">
        <Search size={18} />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索动作、系统或提问…"
          aria-label="搜索动作、系统或提问"
        />
        <kbd>ESC</kbd>
      </div>

      <div className="command-results">
        {groups.map((group) => {
          const groupItems = items.filter((item) => item.group === group);
          if (!groupItems.length) return null;
          return (
            <div className="command-group" key={group}>
              <span className="command-group-label">{group}</span>
              {groupItems.map((item) => {
                const index = items.indexOf(item);
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    className={cx("command-item", index === selected && "is-selected")}
                    onMouseEnter={() => setSelected(index)}
                    onClick={() => onAction(item.action)}
                  >
                    <span className="command-icon">
                      {item.code ? <SystemLogo code={item.code} size="xs" /> : Icon ? <Icon size={15} /> : null}
                    </span>
                    <span className="command-copy">
                      <strong>{item.label}</strong>
                      <small>{item.hint}</small>
                    </span>
                    {index === selected ? <ArrowRight size={13} /> : null}
                  </button>
                );
              })}
            </div>
          );
        })}
        {items.length === 0 ? (
          <div className="command-empty">没有找到匹配项，换个关键词试试。</div>
        ) : null}
      </div>

      <div className="command-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
        <span><CornerDownLeft size={11} /> 打开</span>
        <span><kbd>ESC</kbd> 关闭</span>
        <em><LayoutDashboard size={11} /> 智枢</em>
      </div>
    </ModalShell>
  );
}
