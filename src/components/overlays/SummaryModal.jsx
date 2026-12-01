import React from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Sparkles,
  X,
} from "lucide-react";
import { ModalShell } from "./OverlayShell.jsx";
import { SystemLogo } from "../../lib/ui.jsx";

const BRIEF_TEXT = `# VisionGuard V3.2 本周上线风险简报

日期：2026-11-22 · 项目交付 · 陈曦

## 结论
PRJ-2026-031 无法按 11-25 上线，建议将上线窗口改至 11-27，并在 11-26 到货后锁定 EdgeBox-X1 首批 25 台给核心站点。

## 证据
1. ERP：PRJ-2026-031，合同 ¥1,260,000，承诺 11-25 上线，客户远洋智造。
2. PLM：VisionGuard v3.2.1 模型评测 18/20，仍有 2 项待签，发布门禁未通过。
3. MES：现场联调 40/60，预计 11-26 完成；首次调用超时后已重试。
4. WMS：EdgeBox-X1 缺 25 台，库位 A-01-03，预计 11-26 到货，无直接替代。
5. CRM：远洋智造为战略客户，上线窗口内变更无罚则，接受分批上线。

## 影响
- 1 个项目、6 个交付站点，上线顺延 2 天。
- 客户窗口内变更，违约风险 ¥0。
- 若 11-26 设备到货延迟，核心产线迁移与二期验收可能受影响。

## 建议动作
1. 批准 PRJ-2026-031 上线窗口改至 11-27，触发 ERP + OA saga。
2. 锁定 11-26 到货的 EdgeBox-X1 25 台，优先核心站点联调。
3. 由林嘉同步远洋智造客户成功团队，确认分批上线节奏。

生成：智枢 · DeepAgents · 2026-11-22 21:16
`;

export default function SummaryModal({ onClose, onToast }) {
  const copy = () => {
    navigator.clipboard
      ?.writeText(BRIEF_TEXT)
      .then(() => onToast?.("已复制一页纸", "可直接粘贴到邮件或 IM。", "success"))
      .catch(() => onToast?.("复制失败", "请检查剪贴板权限。", "warning"));
  };

  const download = () => {
    const blob = new Blob([BRIEF_TEXT], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "上线风险简报_PRJ-2026-031.md";
    link.click();
    URL.revokeObjectURL(url);
    onToast?.("一页纸已导出", "Markdown 文件已开始下载。", "success");
  };

  return (
    <ModalShell onClose={onClose} className="summary-modal" label="上线风险摘要">
      <div className="modal-head">
        <div>
          <span className="modal-eyebrow">
            <Sparkles size={13} />
            一页纸 · 自动生成
          </span>
          <h2>上线风险简报</h2>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="关闭">
          <X size={18} />
        </button>
      </div>

      <div className="brief-paper">
        <div className="brief-topline">
          <span>ZHISHU / BRIEF 042</span>
          <span>2026-11-22 · 21:16</span>
        </div>
        <h1>VisionGuard V3.2 本周上线：建议改期至 11 月 27 日</h1>
        <p className="brief-lead">
          一个项目、两项模型评测、25 台边缘设备，已经合成同一个判断。客户上线窗口内，变更无罚则。
        </p>

        <div className="brief-sources">
          {["ERP", "PLM", "MES", "WMS", "CRM"].map((code) => (
            <span key={code}>
              <SystemLogo code={code} size="xs" />
              {code}
            </span>
          ))}
          <em>5 个系统 · 9 条证据</em>
        </div>

        <section className="brief-section">
          <span className="brief-index">01</span>
          <div>
            <h3>判断</h3>
            <p>
              PRJ-2026-031 无法按 11-25 上线。模型评测还剩 2 项，EdgeBox-X1 缺 25
              台，现场联调仅完成 40/60；预计 11-27 收口。PRJ-2026-032（11-29）暂不受影响。
            </p>
          </div>
        </section>

        <section className="brief-section">
          <span className="brief-index">02</span>
          <div>
            <h3>证据</h3>
            <ul>
              <li>ERP：合同 ¥1,260,000，承诺上线 11-25，客户远洋智造。</li>
              <li>PLM：v3.2.1 评测 18/20，复杂光照召回率与小目标误检率待签。</li>
              <li>MES：现场联调 40/60，预计 11-26 完成；首调超时已自动重试。</li>
              <li>WMS：EdgeBox-X1 缺 25 台，11-26 到货，无直接替代。</li>
              <li>CRM：战略客户，窗口内变更无罚则，接受分批上线。</li>
            </ul>
          </div>
        </section>

        <section className="brief-section">
          <span className="brief-index">03</span>
          <div>
            <h3>建议动作</h3>
            <div className="brief-actions">
              <div><span>1</span>批准上线窗口改至 11-27，触发 ERP + OA saga</div>
              <div><span>2</span>锁定 11-26 到货的 EdgeBox-X1 25 台给核心站点</div>
              <div><span>3</span>由林嘉同步远洋智造，确认分批上线节奏</div>
            </div>
          </div>
        </section>

        <div className="brief-impact">
          <div><span>影响项目</span><strong>1 个</strong></div>
          <div><span>交付范围</span><strong>6 个站点</strong></div>
          <div><span>顺延</span><strong>+2 天</strong></div>
          <div><span>违约风险</span><strong className="is-safe">¥0</strong></div>
        </div>

        <div className="brief-signoff">
          <div>
            <span>由智枢生成</span>
            <strong>未改写任何业务系统 · 需人工确认后执行</strong>
          </div>
          <div className="brief-check">
            <Check size={13} />
            DeepAgents 已核对
          </div>
        </div>
      </div>

      <div className="modal-foot">
        <button className="ghost-button" onClick={copy}>
          <Copy size={14} />
          复制摘要
        </button>
        <button className="primary-button" onClick={download}>
          <Download size={14} />
          下载 .md
          <ArrowRight size={13} />
        </button>
      </div>
    </ModalShell>
  );
}
