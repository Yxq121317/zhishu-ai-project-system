import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cx } from "../../lib/ui.jsx";

function Backdrop({ children, onClose }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("has-overlay");
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("has-overlay");
    };
  }, [onClose]);

  return (
    <div
      className="overlay-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}

export function ModalShell({ children, onClose, className, label }) {
  return (
    <Backdrop onClose={onClose}>
      <div
        className={cx("modal-shell", className)}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </Backdrop>
  );
}

export function DrawerShell({ children, onClose, className, label }) {
  return (
    <Backdrop onClose={onClose}>
      <aside
        className={cx("drawer-shell", className)}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {children}
      </aside>
    </Backdrop>
  );
}

export function DrawerHead({ eyebrow, title, onClose, children }) {
  return (
    <div className="drawer-head">
      <div>
        {eyebrow ? <span className="drawer-eyebrow">{eyebrow}</span> : null}
        <h2>{title}</h2>
        {children}
      </div>
      <button className="icon-button" onClick={onClose} aria-label="关闭">
        <X size={18} />
      </button>
    </div>
  );
}
