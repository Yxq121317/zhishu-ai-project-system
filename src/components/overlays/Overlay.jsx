import React from "react";
import ApproveModal from "./ApproveModal.jsx";
import EditModal from "./EditModal.jsx";
import SystemDrawer from "./SystemDrawer.jsx";
import TraceDrawer from "./TraceDrawer.jsx";
import ApprovalDrawer from "./ApprovalDrawer.jsx";
import SummaryModal from "./SummaryModal.jsx";
import CommandPalette from "./CommandPalette.jsx";
import NotificationsDrawer from "./NotificationsDrawer.jsx";
import MobileRail from "./MobileRail.jsx";

export default function Overlay({ overlay, ...props }) {
  if (!overlay) return null;

  const {
    approvals,
    activeApproval,
    role,
    traces,
    systems,
    onClose,
    onApprove,
    onEdit,
    onSubmitApproval,
    onPatchApproval,
    onOpenApproval,
    onOpenSystem,
    onOpenTrace,
    onOpenSummary,
    onSendPrompt,
    onCommandAction,
    onToast,
    onSync,
  } = props;

  const approval = approvals.find((item) => item.id === overlay.approvalId) ?? activeApproval;
  const system = systems.find((item) => item.code === overlay.code);

  if (overlay.type === "approve") {
    return (
      <ApproveModal
        approval={approval}
        onClose={onClose}
        onSubmit={onSubmitApproval}
        onOpenApproval={onOpenApproval}
        onToast={onToast}
      />
    );
  }

  if (overlay.type === "edit") {
    return (
      <EditModal
        approval={approval}
        onClose={onClose}
        onSave={(id, patch) => {
          onPatchApproval(id, patch);
          onToast?.("草稿已更新", `${approval.order} 的新上线日暂存为 ${patch.newDateLabel}，尚未写库。`, "success");
          onClose();
        }}
      />
    );
  }

  if (overlay.type === "system") {
    return (
      <SystemDrawer
        system={system}
        traces={traces}
        onClose={onClose}
        onOpenTrace={() => {
          onClose();
          onOpenTrace();
        }}
        onSendPrompt={(text) => {
          onClose();
          onSendPrompt(text);
        }}
      />
    );
  }

  if (overlay.type === "trace") {
    return <TraceDrawer traces={traces} onClose={onClose} onToast={onToast} />;
  }

  if (overlay.type === "approval") {
    return (
      <ApprovalDrawer
        approval={approval}
        role={role}
        onClose={onClose}
        onApprove={onApprove}
        onEdit={onEdit}
        onToast={onToast}
      />
    );
  }

  if (overlay.type === "summary") {
    return <SummaryModal onClose={onClose} onToast={onToast} />;
  }

  if (overlay.type === "command") {
    return (
      <CommandPalette
        systems={systems}
        onClose={onClose}
        onAction={onCommandAction}
      />
    );
  }

  if (overlay.type === "notifications") {
    return (
      <NotificationsDrawer
        approvals={approvals}
        onClose={onClose}
        onOpenApproval={onOpenApproval}
        onOpenSystem={onOpenSystem}
        onOpenTrace={onOpenTrace}
      />
    );
  }

  if (overlay.type === "rail") {
    return (
      <MobileRail
        onClose={onClose}
        traces={traces}
        approval={activeApproval}
        role={role}
        syncing={props.syncing}
        onSync={onSync}
        onOpenTrace={onOpenTrace}
        onApprove={onApprove}
        onEdit={onEdit}
        onOpenApproval={onOpenApproval}
      />
    );
  }

  return null;
}
