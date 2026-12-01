import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  APPROVALS,
  INITIAL_MESSAGES,
  ROLE_OPTIONS,
  SYSTEMS,
  TRACES,
} from "../shared/data.js";
import Sidebar from "./components/Sidebar.jsx";
import MainHeader from "./components/MainHeader.jsx";
import DeskView from "./components/DeskView.jsx";
import ApprovalsView from "./components/ApprovalsView.jsx";
import SystemsView from "./components/SystemsView.jsx";
import RightRail from "./components/RightRail.jsx";
import Overlay from "./components/overlays/Overlay.jsx";
import Toasts from "./components/Toasts.jsx";
import { askAgent, fetchAgentHealth, submitApprovalChange } from "./lib/agentClient.js";
import { formatTime } from "./lib/ui.jsx";

const uid = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;

function offlineReply(message) {
  if (/领导|汇报|一页|摘要/.test(message)) {
    return {
      answer:
        "一页纸已生成，可以直接转给领导。\n\n• 判断：PRJ-2026-031 无法按 11-25 上线，建议改到 11-27。\n• 原因：PLM 评测 18/20，EdgeBox-X1 缺 25 台，现场联调 40/60。\n• 影响：1 个项目、6 个站点；客户窗口内变更无罚则。\n\n下一步：打开「一页纸摘要」复制或下载。",
      trace: TRACES,
      summary: true,
      mode: "demo",
      latencyMs: 820,
    };
  }
  if (/EdgeBox|替代|库存|资源|设备/.test(message)) {
    return {
      answer:
        "缺的不是“没买”，是到货节奏与联调进度错位。\n\n• EdgeBox-X1 可用 0，交付缺口 25 台，库位 A-01-03。\n• 在途 25 台预计 11-26 到货；可覆盖核心站点，但联调会压到 11-27。\n• 高配 EdgeBox-X1H 仅 8 台且已被占用，可替代但成本 +18%。\n\n下一步：要抢回 11-26，只能走加急采购或与客户确认 11-27 分批上线。",
      trace: [TRACES[3], TRACES[2], TRACES[0]],
      mode: "demo",
      latencyMs: 760,
    };
  }
  if (/改到|变更|推迟|延后|上线日/.test(message)) {
    return {
      answer:
        "可以改，但不会直接写库。\n\n• 当前上线日 11-25，变更需要同步 ERP 并发起 OA 审批。\n• 请在右侧审批卡或「改一下」中确认新日期与原因。\n• 确认后系统会按 saga 执行；任一步失败自动回滚。\n\n下一步：点击右侧「改一下」，选择新的上线日。",
      trace: TRACES,
      mode: "demo",
      latencyMs: 900,
    };
  }
  return {
    answer:
      "不能按 11-25 上线；按当前节奏预计 11-27 收口。\n\n• ERP：PRJ-2026-031 合同 ¥1,260,000，承诺 11-25 上线。\n• PLM：VisionGuard v3.2.1 评测 18/20，仍有 2 项待签。\n• MES：现场联调 40/60，首调超时后已重试。\n• WMS：EdgeBox-X1 缺 25 台，预计 11-26 到货。\n\n下一步：把上线日改到 11-27，并走 OA 审批。",
    trace: TRACES,
    mode: "demo",
    latencyMs: 840,
  };
}

export default function App() {
  const [view, setView] = useState("desk");
  const [roleId, setRoleId] = useState("delivery");
  const [messages, setMessages] = useState(() => INITIAL_MESSAGES.map((item) => ({ ...item })));
  const [approvals, setApprovals] = useState(() => APPROVALS.map((item) => ({ ...item })));
  const [activeApprovalId, setActiveApprovalId] = useState("APR-1182");
  const [traces, setTraces] = useState(() => TRACES.map((item) => ({ ...item })));
  const [systems, setSystems] = useState(() => SYSTEMS.map((item) => ({ ...item })));
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [agentInfo, setAgentInfo] = useState({
    mode: "checking",
    engine: "DeepAgents",
    model: "",
    configured: false,
  });
  const [overlay, setOverlay] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [lastSync, setLastSync] = useState(new Date());
  const [scrollSignal, setScrollSignal] = useState(0);
  const syncTimer = useRef(null);

  const role = ROLE_OPTIONS.find((item) => item.id === roleId) ?? ROLE_OPTIONS[0];
  const activeApproval =
    approvals.find((item) => item.id === activeApprovalId) ?? approvals[0];
  const pendingApprovals = approvals.filter((item) => item.status === "pending");
  const highCount = pendingApprovals.filter((item) => item.priority === "high").length;

  const notify = useCallback((title, detail, tone = "info") => {
    const id = uid("toast");
    setToasts((current) => [...current, { id, title, detail, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  useEffect(() => {
    let alive = true;
    fetchAgentHealth()
      .then((payload) => {
        if (!alive) return;
        setAgentInfo(payload.agent ?? { mode: "offline", engine: "DeepAgents" });
      })
      .catch(() => {
        if (!alive) return;
        setAgentInfo({ mode: "offline", engine: "DeepAgents", model: "", configured: false });
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, []);

  const closeOverlay = useCallback(() => setOverlay(null), []);

  const navigate = useCallback((nextView) => {
    setView(nextView);
    setSidebarOpen(false);
  }, []);

  const handleSync = useCallback(() => {
    if (syncing) return;
    setSyncing(true);
    setLastSync(new Date());
    syncTimer.current = window.setTimeout(() => {
      setSyncing(false);
      setSystems((current) =>
        current.map((item) =>
          item.status === "syncing" ? item : { ...item, lastSync: "刚刚" },
        ),
      );
      notify("同步完成", "8 个系统已对齐；BI 正在做增量更新，不影响当前判断。", "success");
    }, 1500);
  }, [notify, syncing]);

  const handleRoleChange = useCallback(
    (nextRoleId) => {
      const nextRole = ROLE_OPTIONS.find((item) => item.id === nextRoleId);
      setRoleId(nextRoleId);
      if (!nextRole) return;
      notify(
        `已切换到${nextRole.label}视角`,
        nextRole.writable ? "ERP / OA 写权限已恢复；所有写操作仍需人工确认。" : "当前为只读视角，写操作按钮已收起。",
        "info",
      );
    },
    [notify],
  );

  const handleNewSession = useCallback(() => {
    setMessages([
      {
        id: uid("intro"),
        role: "assistant",
        kind: "intro",
        time: formatTime(),
      },
    ]);
    setView("desk");
    setSidebarOpen(false);
    setScrollSignal((value) => value + 1);
    notify("已新建决策", "从一个业务问题开始，Agent 会自己去跨系统取证。", "success");
  }, [notify]);

  const sendMessage = useCallback(
    async (rawText) => {
      const text = String(rawText ?? "").trim();
      if (!text || busy) return;

      const userMessage = {
        id: uid("user"),
        role: "user",
        text,
        time: formatTime(),
      };
      const history = messages
        .filter((item) => item.text && (item.role === "user" || item.kind === "agent"))
        .slice(-8)
        .map((item) => ({ role: item.role, content: item.text }));

      setMessages((current) => [...current, userMessage]);
      setScrollSignal((value) => value + 1);
      setBusy(true);

      try {
        const [data] = await Promise.all([
          askAgent({ message: text, roleId, history }),
          new Promise((resolve) => window.setTimeout(resolve, 850)),
        ]);
        const assistantMessage = {
          id: uid("agent"),
          role: "assistant",
          kind: "agent",
          text: data.answer,
          time: formatTime(),
          trace: data.trace ?? [],
          meta: {
            mode: data.mode,
            model: data.model,
            latencyMs: data.latencyMs,
            summary: Boolean(data.summary),
            fallbackReason: data.fallbackReason,
          },
        };
        setMessages((current) => [...current, assistantMessage]);
        setScrollSignal((value) => value + 1);
        setAgentInfo((current) => ({
          ...current,
          mode: data.mode ?? current.mode,
          model: data.model ?? current.model,
        }));

        if (data.trace?.length) setTraces(data.trace);

        if (data.approvalDraft) {
          setApprovals((current) => {
            const exists = current.some((item) => item.id === data.approvalDraft.id);
            if (exists) {
              return current.map((item) =>
                item.id === data.approvalDraft.id ? data.approvalDraft : item,
              );
            }
            return [data.approvalDraft, ...current];
          });
          setActiveApprovalId(data.approvalDraft.id);
          notify("已生成上线变更草稿", "右侧审批卡等你确认；Agent 没有直接写库。", "info");
        }

        if (data.fallbackReason) {
          notify("DeepAgents 已回退", data.fallbackReason, "warning");
        }

        if (data.summary) {
          window.setTimeout(() => setOverlay({ type: "summary" }), 420);
        }
      } catch (error) {
        const fallback = offlineReply(text);
        setMessages((current) => [
          ...current,
          {
            id: uid("agent"),
            role: "assistant",
            kind: "agent",
            text: fallback.answer,
            time: formatTime(),
            trace: fallback.trace,
            meta: {
              mode: "demo",
              latencyMs: fallback.latencyMs,
              summary: fallback.summary,
              fallbackReason: `Agent API 未连接：${error.message}`,
            },
          },
        ]);
        setTraces(fallback.trace);
        setScrollSignal((value) => value + 1);
        setAgentInfo((current) => ({ ...current, mode: "offline" }));
        notify("Agent 未连接", "已切换到本地决策引擎，界面与审批流仍可演示。", "warning");
        if (fallback.summary) {
          window.setTimeout(() => setOverlay({ type: "summary" }), 420);
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, messages, notify, roleId],
  );

  const submitApproval = useCallback(
    async (payload) => {
      const data = await submitApprovalChange(payload);
      setApprovals((current) =>
        current.map((item) =>
          item.id === payload.approvalId
            ? {
                ...item,
                status: "submitted",
                oaId: data.oaId,
                newDate: data.newDate,
                newDateLabel: data.newDate.slice(5),
                reason: payload.reason,
              }
            : item,
        ),
      );
      setTraces((current) => [
        ...current,
        {
          id: uid("oa"),
          index: String(current.length + 1).padStart(2, "0"),
          system: "OA",
          action: "oa.approval.create",
          title: "审批单已创建",
          detail: `${data.oaId} · ${payload.title ?? "审批"} · 已通知协作群`,
          meta: "写操作 · 已确认",
          latency: 420,
          status: "ok",
          requestId: `req_${data.oaId.toLowerCase()}`,
          records: 1,
        },
      ]);
      return data;
    },
    [],
  );

  const patchApproval = useCallback((id, patch) => {
    setApprovals((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }, []);

  const openApproval = useCallback((id) => {
    if (!id) return;
    setOverlay({ type: "approval", approvalId: id });
  }, []);

  const openApprove = useCallback((id) => {
    if (!id) return;
    setOverlay({ type: "approve", approvalId: id });
  }, []);

  const openEdit = useCallback((id) => {
    if (!id) return;
    setOverlay({ type: "edit", approvalId: id });
  }, []);

  const openSystem = useCallback((code) => {
    setOverlay({ type: "system", code });
  }, []);

  const openTrace = useCallback(() => {
    setOverlay({ type: "trace" });
  }, []);

  const openSummary = useCallback(() => {
    setOverlay({ type: "summary" });
  }, []);

  const locateApproval = useCallback(() => {
    if (window.matchMedia("(max-width: 1239px)").matches) {
      openApproval(activeApproval.id);
      return;
    }
    const card = document.getElementById("approvalCard");
    if (!card) {
      openApproval(activeApproval.id);
      return;
    }
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    card.classList.add("is-flashing");
    window.setTimeout(() => card.classList.remove("is-flashing"), 1800);
  }, [activeApproval.id, openApproval]);

  const sendPrompt = useCallback(
    (text) => {
      setView("desk");
      setOverlay(null);
      window.setTimeout(() => sendMessage(text), 80);
    },
    [sendMessage],
  );

  const handleCommandAction = useCallback(
    (action) => {
      setOverlay(null);
      if (!action) return;
      if (action.type === "view") {
        setView(action.view);
        return;
      }
      if (action.type === "sync") {
        handleSync();
        return;
      }
      if (action.type === "prompt") {
        setView("desk");
        window.setTimeout(() => sendMessage(action.text), 60);
        return;
      }
      if (action.type === "trace") window.setTimeout(() => setOverlay({ type: "trace" }), 10);
      if (action.type === "summary") window.setTimeout(() => setOverlay({ type: "summary" }), 10);
      if (action.type === "system") {
        window.setTimeout(() => setOverlay({ type: "system", code: action.code }), 10);
      }
    },
    [handleSync, sendMessage],
  );

  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOverlay({ type: "command" });
        return;
      }
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
      if (
        !isTyping &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        event.key.toLowerCase() === "n"
      ) {
        event.preventDefault();
        handleNewSession();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNewSession]);

  const overlayProps = {
    overlay,
    approvals,
    activeApproval,
    role,
    traces,
    systems,
    syncing,
    onClose: closeOverlay,
    onApprove: openApprove,
    onEdit: openEdit,
    onSubmitApproval: submitApproval,
    onPatchApproval: patchApproval,
    onOpenApproval: openApproval,
    onOpenSystem: openSystem,
    onOpenTrace: openTrace,
    onOpenSummary: openSummary,
    onSendPrompt: sendPrompt,
    onCommandAction: handleCommandAction,
    onToast: notify,
    onSync: handleSync,
  };

  return (
    <div className="app-shell">
      <Sidebar
        view={view}
        role={role}
        pendingCount={pendingApprovals.length}
        systems={systems}
        agentInfo={agentInfo}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={navigate}
        onRoleChange={handleRoleChange}
        onNewSession={handleNewSession}
        onOpenSystem={openSystem}
        onOpenTrace={openTrace}
      />

      <div
        className={`sidebar-scrim ${sidebarOpen ? "is-open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <main className="workspace">
        <MainHeader
          view={view}
          role={role}
          syncing={syncing}
          lastSync={lastSync}
          onSync={handleSync}
          onPalette={() => setOverlay({ type: "command" })}
          onNotifications={() => setOverlay({ type: "notifications" })}
          onMenu={() => setSidebarOpen(true)}
          onOpenRail={() => setOverlay({ type: "rail" })}
        />

        <div className="workspace-body">
          {view === "desk" ? (
            <DeskView
              messages={messages}
              role={role}
              approval={activeApproval}
              busy={busy}
              scrollSignal={scrollSignal}
              agentInfo={agentInfo}
              pendingCount={pendingApprovals.length}
              highCount={highCount}
              onSend={sendMessage}
              onOpenSystem={openSystem}
              onOpenTrace={openTrace}
              onOpenSummary={openSummary}
              onLocateApproval={locateApproval}
              onOpenApproval={openApproval}
              onOpenApprovals={() => setView("approvals")}
            />
          ) : null}

          {view === "approvals" ? (
            <ApprovalsView approvals={approvals} onOpenApproval={openApproval} />
          ) : null}

          {view === "systems" ? (
            <SystemsView
              systems={systems}
              syncing={syncing}
              onSync={handleSync}
              onOpenSystem={openSystem}
            />
          ) : null}
        </div>
      </main>

      <aside className="rail" aria-label="执行轨迹与待办">
        <RightRail
          traces={traces}
          approval={activeApproval}
          role={role}
          syncing={syncing}
          onSync={handleSync}
          onOpenTrace={openTrace}
          onApprove={openApprove}
          onEdit={openEdit}
          onOpenApproval={openApproval}
          onOpenSystem={openSystem}
        />
      </aside>

      <Overlay {...overlayProps} />
      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
