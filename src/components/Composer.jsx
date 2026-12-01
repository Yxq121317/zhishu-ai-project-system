import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, CornerDownLeft, Sparkles } from "lucide-react";
import { AGENT_SUGGESTIONS } from "../../shared/data.js";
import { cx } from "../lib/ui.jsx";

function engineCopy(agentInfo) {
  if (agentInfo.mode === "deepagents") return "DeepAgents · 已连接";
  if (agentInfo.mode === "demo") return "DeepAgents · 演示回退";
  if (agentInfo.mode === "checking") return "正在连接 Agent";
  return "DeepAgents · 本地";
}

export default function Composer({ role, busy, agentInfo, onSubmit }) {
  const [value, setValue] = useState("");
  const textareaRef = useRef(null);
  const suggestions = AGENT_SUGGESTIONS.slice(0, 3);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(132, Math.max(26, textarea.scrollHeight))}px`;
  }, [value]);

  const submit = () => {
    const text = value.trim();
    if (!text || busy) return;
    onSubmit(text);
    setValue("");
  };

  const useSuggestion = (suggestion) => {
    setValue(suggestion);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  return (
    <div className="composer-wrap">
      <div className="quick-row" aria-label="建议提问">
        <span className="quick-label">
          <Sparkles size={12} />
          试试
        </span>
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            className="quick-chip"
            onClick={() => useSuggestion(suggestion)}
            disabled={busy}
          >
            {suggestion}
          </button>
        ))}
      </div>

      <form
        className={cx("composer", busy && "is-busy")}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="composer-topline">
          <span
            className={cx(
              "engine-status",
              agentInfo.mode === "deepagents" && "is-online",
              agentInfo.mode === "demo" && "is-demo",
            )}
          >
            <span className="engine-dot" />
            {engineCopy(agentInfo)}
          </span>
          <span className="composer-scope">
            {role.writable ? "8 个只读 · 2 个可写" : "8 个只读 · 写权限未授予"} · 以「{role.label}」身份
          </span>
        </div>

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={`以「${role.label}」身份说一句话，比如：VisionGuard V3.2 这周能上线吗？`}
          aria-label="向智枢提问"
          disabled={busy}
        />

        <div className="composer-bottom">
          <span className="composer-hint">
            <ShieldLine />
            写操作会在提交前请你确认
          </span>
          <div className="composer-actions">
            <kbd className="enter-hint">
              <CornerDownLeft size={12} />
              Enter
            </kbd>
            <button className="send-button" type="submit" disabled={!value.trim() || busy}>
              <span>{busy ? "执行中" : "发送"}</span>
              <ArrowUp size={15} strokeWidth={2.1} />
            </button>
          </div>
        </div>
      </form>

      <div className="composer-foot">
        <span>Enter 发送 · Shift + Enter 换行</span>
        <span>所有调用均记录审计轨迹</span>
      </div>
    </div>
  );
}

function ShieldLine() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9.5 12 1.8 1.8L15 10" />
    </svg>
  );
}
