import React from "react";
import { SYSTEMS } from "../../shared/data.js";

export function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

export function SystemLogo({ code, size = "md", muted = false }) {
  const system = SYSTEMS.find((item) => item.code === code);
  return (
    <span
      className={cx("sys-logo", `sys-logo--${size}`, muted && "is-muted")}
      style={{ "--sys": system?.color ?? "#9aa7b4" }}
      aria-hidden="true"
    >
      <span>{code}</span>
    </span>
  );
}

export function BrandMark({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className="brand-mark"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="11" fill="url(#zs-brand)" />
      <path
        d="M18 18 10 10m8 8 8-8m-8 8v9"
        stroke="#041a14"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="3.2" fill="#041a14" />
      <circle cx="10" cy="10" r="2.1" fill="#041a14" />
      <circle cx="26" cy="10" r="2.1" fill="#041a14" />
      <circle cx="18" cy="27" r="2.1" fill="#041a14" />
      <defs>
        <linearGradient id="zs-brand" x1="4" y1="2" x2="32" y2="35" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8AF3D6" />
          <stop offset="1" stopColor="#38D4AF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function AgentAvatar({ size = 34 }) {
  return (
    <span className="agent-avatar" style={{ width: size, height: size }} aria-hidden="true">
      枢
    </span>
  );
}

export function StatusDot({ status = "ok" }) {
  return <span className={cx("status-dot", `is-${status}`)} aria-hidden="true" />;
}

function InlineText({ text }) {
  const tokens = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, index) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return <strong key={index}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("`") && token.endsWith("`")) {
      return <code key={index}>{token.slice(1, -1)}</code>;
    }
    return <React.Fragment key={index}>{token}</React.Fragment>;
  });
}

/** Minimal, safe renderer for the short structured answers produced by the agent. */
export function RichText({ text, className }) {
  const blocks = String(text ?? "")
    .trim()
    .split(/\n{2,}/)
    .filter(Boolean);

  return (
    <div className={cx("rich-text", className)}>
      {blocks.map((block, blockIndex) => {
        const lines = block.split("\n").filter(Boolean);
        const isList = lines.every((line) => /^([•\-*]|\d+\.)\s+/.test(line.trim()));
        if (isList) {
          return (
            <ul key={blockIndex}>
              {lines.map((line, index) => (
                <li key={index}>
                  <InlineText text={line.replace(/^([•\-*]|\d+\.)\s+/, "")} />
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={blockIndex}>
            {lines.map((line, index) => (
              <React.Fragment key={index}>
                <InlineText text={line} />
                {index < lines.length - 1 ? <br /> : null}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export function formatTime(date = new Date()) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatDateCN(date = new Date()) {
  const week = ["日", "一", "二", "三", "四", "五", "六"][date.getDay()];
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日 · 周${week}`;
}

export function formatShortDate(iso) {
  if (!iso) return "—";
  const [, month, day] = iso.split("-");
  return `${Number(month)} 月 ${Number(day)} 日`;
}
