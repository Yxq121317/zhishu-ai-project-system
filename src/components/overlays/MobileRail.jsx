import React from "react";
import { DrawerShell } from "./OverlayShell.jsx";
import RightRail from "../RightRail.jsx";

export default function MobileRail({ onClose, ...props }) {
  return (
    <DrawerShell onClose={onClose} className="mobile-rail-drawer" label="执行轨迹与待办">
      <div className="mobile-rail-top">
        <span>执行轨迹与拍板区</span>
        <button className="text-button" onClick={onClose}>关闭</button>
      </div>
      <RightRail embedded {...props} />
    </DrawerShell>
  );
}
