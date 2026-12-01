import React, { useEffect, useRef, useState } from "react";
import { AgentAvatar, formatDateCN } from "../lib/ui.jsx";
import ChatMessage from "./ChatMessage.jsx";

const AGENT_STEPS = ["ERP 项目与合同", "PLM 模型评测", "MES / WMS 交付条件", "合成上线判断"];

function Typing() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((value) => Math.min(value + 1, AGENT_STEPS.length - 1));
    }, 260);
    return () => clearInterval(timer);
  }, []);

  const percent = Math.round(((tick + 1) / AGENT_STEPS.length) * 100);

  return (
    <div className="message is-assistant typing-message">
      <div className="message-avatar">
        <AgentAvatar size={34} />
      </div>
      <div className="message-main">
        <div className="message-meta">
          <strong>智枢</strong>
          <span className="message-tag">正在取证</span>
        </div>
        <div className="typing-panel">
          <div className="typing-bubble">
            <span className="typing-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>正在调用 {AGENT_STEPS[tick]}，并交叉核对上线条件…</span>
          </div>
          <div
            className="typing-progress"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={percent}
            aria-label="Agent 取证进度"
          >
            <div className="typing-progress-head">
              <span>跨系统取证</span>
              <em>
                {tick + 1} / {AGENT_STEPS.length} · {percent}%
              </em>
            </div>
            <div className="typing-progress-track">
              <i style={{ width: `${percent}%` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChatFeed({
  messages,
  role,
  approval,
  busy,
  scrollSignal,
  onOpenSystem,
  onOpenTrace,
  onOpenSummary,
  onLocateApproval,
  onOpenApproval,
}) {
  const endRef = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [scrollSignal, busy]);

  return (
    <div className="chat-scroll">
      <div className="chat-inner">
        <div className="feed-stamp">
          <span>今天 · {formatDateCN(new Date("2026-11-22T21:15:00+08:00"))}</span>
          <span className="feed-session">会话 #DYA-0921</span>
        </div>
        {messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            role={role}
            approval={approval}
            onOpenSystem={onOpenSystem}
            onOpenTrace={onOpenTrace}
            onOpenSummary={onOpenSummary}
            onLocateApproval={onLocateApproval}
            onOpenApproval={onOpenApproval}
          />
        ))}
        {busy ? <Typing /> : null}
        <div ref={endRef} className="feed-end" />
      </div>
    </div>
  );
}
