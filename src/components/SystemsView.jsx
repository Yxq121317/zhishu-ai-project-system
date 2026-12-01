import React from "react";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Layers3,
  Network,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Waypoints,
} from "lucide-react";
import { BrandMark, SystemLogo, cx } from "../lib/ui.jsx";

const LAYERS = [
  {
    name: "产品数据层",
    index: "01",
    desc: "定义 AI 产品做什么、模型是哪个版本、素材从哪里来。",
  },
  {
    name: "交易与执行层",
    index: "02",
    desc: "让项目、交付任务、硬件资源与上线节点在同一节奏上运转。",
  },
  {
    name: "经营与客户层",
    index: "03",
    desc: "把客户、经营数据与内部协作接回同一个决策。",
  },
];

function SystemCard({ system, onOpen }) {
  const syncing = system.status === "syncing";
  return (
    <button className={cx("system-card", syncing && "is-syncing")} onClick={() => onOpen(system.code)}>
      <div className="system-card-top">
        <SystemLogo code={system.code} size="md" muted={syncing} />
        <span className={cx("connection-state", syncing ? "is-syncing" : "is-online")}>
          <span className="system-health" />
          {syncing ? "同步中" : "已连接"}
        </span>
      </div>

      <div className="system-card-code">
        <strong>{system.code}</strong>
        <span className={cx("permission-pill", system.permission === "write" && "is-write")}>
          {system.permission === "write" ? "可写" : "只读"}
        </span>
      </div>
      <h3>{system.name}</h3>
      <p>{system.essence}</p>

      <div className="field-chips">
        {system.fields.slice(0, 3).map((field) => (
          <span key={field}>{field}</span>
        ))}
      </div>

      <div className="system-card-foot">
        <span>今日 {system.todayCalls} 次调用</span>
        <span className="sync-at">{syncing ? "正在拉取..." : `同步于 ${system.lastSync}`}</span>
        <ArrowUpRight size={14} />
      </div>
    </button>
  );
}

export default function SystemsView({ systems, syncing, onSync, onOpenSystem }) {
  const reachable = systems.filter((item) => item.status !== "syncing").length;
  const writable = systems.filter((item) => item.permission === "write").length;

  return (
    <div className="page-scroll">
      <div className="page-inner">
        <div className="page-intro">
          <div>
            <span className="page-kicker">
              <Network size={13} />
              统一接入层
            </span>
            <p>
              每个系统保留自己的事实来源；智枢只做语义对齐、权限裁剪与证据编排，不复制一套“假账本”。
            </p>
          </div>
          <button className={cx("ghost-button", syncing && "is-loading")} onClick={onSync}>
            <RefreshCw size={14} />
            {syncing ? "同步中…" : "同步全部系统"}
          </button>
        </div>

        <div className="hub-map">
          <div className="hub-sources">
            <span className="hub-map-label">9 个事实来源</span>
            <div className="hub-source-grid">
              {systems.map((system) => (
                <button key={system.code} onClick={() => onOpenSystem(system.code)}>
                  <SystemLogo code={system.code} size="xs" muted={system.status === "syncing"} />
                  <span>{system.code}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="hub-connector" aria-hidden="true">
            <span className="hub-line" />
            <Waypoints size={15} />
            <span className="hub-line" />
          </div>

          <div className="hub-core">
            <div className="hub-core-brand">
              <BrandMark size={30} />
              <div>
                <strong>智枢</strong>
                <small>决策语义层</small>
              </div>
            </div>
            <div className="hub-core-stats">
              <span>
                <b>{reachable}</b> 可达
              </span>
              <span>
                <b>{writable}</b> 可写
              </span>
              <span>
                <b>34</b> 字段映射
              </span>
            </div>
            <div className="hub-core-note">
              <ShieldCheck size={12} />
              按角色裁剪字段 · 写操作需拍板
            </div>
          </div>

          <div className="hub-connector" aria-hidden="true">
            <span className="hub-line" />
            <ArrowRight size={15} />
            <span className="hub-line" />
          </div>

          <div className="hub-outputs">
            <span className="hub-map-label">沉淀为 3 种动作</span>
            <div className="hub-output-card">
              <span className="hub-output-icon is-mint"><Sparkles size={14} /></span>
              <div><strong>决策摘要</strong><small>一页纸 · 可追溯</small></div>
            </div>
            <div className="hub-output-card">
              <span className="hub-output-icon is-amber"><Layers3 size={14} /></span>
              <div><strong>审批流</strong><small>跨系统 saga</small></div>
            </div>
            <div className="hub-output-card">
              <span className="hub-output-icon is-blue"><Activity size={14} /></span>
              <div><strong>执行回写</strong><small>幂等 · 可回滚</small></div>
            </div>
          </div>
        </div>

        <div className="systems-summary">
          <span><CheckCircle2 size={13} /> {reachable} 个系统正常</span>
          <span><Database size={13} /> 12 个核心对象</span>
          <span><ShieldCheck size={13} /> 2 个系统可写</span>
          <span className="is-warn"><RefreshCw size={13} /> BI 增量同步中</span>
        </div>

        {LAYERS.map((layer) => {
          const items = systems.filter((system) => system.layer === layer.name);
          return (
            <section className="layer-section" key={layer.name}>
              <div className="layer-heading">
                <span className="layer-number">{layer.index}</span>
                <div>
                  <h2>{layer.name}</h2>
                  <p>{layer.desc}</p>
                </div>
                <span className="layer-count">{items.length} 个系统</span>
              </div>
              <div className="system-grid">
                {items.map((system) => (
                  <SystemCard key={system.code} system={system} onOpen={onOpenSystem} />
                ))}
              </div>
            </section>
          );
        })}

        <div className="systems-footnote">
          <ArrowDown size={13} />
          <span>所有字段都通过权限裁剪后进入 Agent 上下文；未授权字段不会出现在回答里。</span>
        </div>
      </div>
    </div>
  );
}
