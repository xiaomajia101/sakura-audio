/**
 * UI 渲染层
 * ============================
 * 纯渲染函数 + 少量局部更新工具。事件绑定在 main.js 中统一处理。
 */

import { listProviders, STYLE_DEFS, DURATION_PLANS, LANGUAGES } from './providers/index.js';
import { EXPORT_FILES } from './exporters.js';

export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const pad2 = (n) => String(n).padStart(2, '0');

/* ---------------- Toast ---------------- */

let toastTimer = null;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('is-show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-show'), 2200);
}

/* ---------------- 顶部 Stepper & 状态 ---------------- */

const STEPS = [
  { key: 'brief', label: 'Brief', anchor: null },
  { key: 'copy', label: '文案', anchor: 'sec-copy' },
  { key: 'script', label: '脚本', anchor: 'sec-script' },
  { key: 'board', label: '分镜', anchor: 'sec-board' },
  { key: 'image', label: '图像', anchor: 'sec-board' },
  { key: 'video', label: '视频', anchor: 'sec-board' },
  { key: 'export', label: '导出', anchor: 'sec-export' },
];

export function renderStepper(project, generating) {
  const el = document.getElementById('stepper');
  const ready = project?.status === 'ready';
  const imgDone = ready && project.scenes.every((s) => s.image.status === 'done');
  const vidDone = ready && project.scenes.every((s) => s.video.status === 'done');
  const doneMap = { brief: ready || generating, copy: ready, script: ready, board: ready, image: imgDone, video: vidDone, export: false };
  let activeKey = 'brief';
  if (generating) activeKey = 'copy';
  else if (ready) activeKey = vidDone ? 'export' : imgDone ? 'video' : 'image';

  el.innerHTML = STEPS.map((s, i) => `
    ${i > 0 ? '<span class="step-arrow">›</span>' : ''}
    <button class="step ${doneMap[s.key] ? 'is-done' : ''} ${s.key === activeKey ? 'is-active' : ''}"
            data-action="goto" data-anchor="${s.anchor || ''}">
      <span class="step-idx">${doneMap[s.key] ? '✓' : i + 1}</span>${s.label}
    </button>`).join('');
}

export function renderStatusPill(project, generating) {
  const el = document.getElementById('projectStatus');
  el.classList.remove('is-ready', 'is-working');
  if (generating) {
    el.classList.add('is-working');
    el.innerHTML = '<span class="dot"></span>方案生成中…';
  } else if (project?.status === 'ready') {
    el.classList.add('is-ready');
    el.innerHTML = `<span class="dot"></span>方案就绪 · ${project.scenes.length} 个镜头`;
  } else {
    el.innerHTML = '<span class="dot"></span>等待 Brief';
  }
}

/* ---------------- 模型引擎面板 ---------------- */

const KIND_LABELS = { text: '文案·脚本', image: '图片生成', video: '视频生成' };

export function renderProviders() {
  const el = document.getElementById('providerList');
  el.innerHTML = ['text', 'image', 'video'].map((kind) => {
    const providers = listProviders(kind);
    const active = providers.find((p) => p.ready) || providers[0];
    const alts = providers.filter((p) => p !== active).map((p) => p.name).join(' · ');
    return `
      <div class="provider-row">
        <span class="provider-kind">${KIND_LABELS[kind]}</span>
        <div style="flex:1;min-width:0">
          <div class="provider-name">${esc(active.name)}</div>
          ${alts ? `<div class="provider-alts">可接入：${esc(alts)}</div>` : ''}
        </div>
        <span class="provider-tag ${active.ready ? '' : 'is-todo'}">${active.ready ? '已启用' : '待接入'}</span>
      </div>`;
  }).join('');
}

/* ---------------- 产品图片上传区 ---------------- */

const PIMG_BADGE = {
  raw: { cls: '', label: '原图' },
  enhancing: { cls: 'is-enhancing', label: 'AI 修饰中' },
  enhanced: { cls: 'is-enhanced', label: '✓ 已修饰' },
  failed: { cls: '', label: '修饰失败' },
};

export function renderProductImages(images) {
  const el = document.getElementById('productImages');
  const thumbs = images.map((im) => {
    const b = PIMG_BADGE[im.status] || PIMG_BADGE.raw;
    return `
    <div class="pimg" title="${esc(im.name)}">
      <img src="${im.enhancedUrl || im.url}" alt="${esc(im.name)}">
      ${im.status === 'enhancing' ? '<div class="pimg-overlay"><span class="ms-spin"></span></div>' : ''}
      <span class="pimg-badge ${b.cls}">${b.label}</span>
      <button type="button" class="pimg-remove" data-action="pimg-remove" data-id="${im.id}" aria-label="删除">✕</button>
    </div>`;
  }).join('');
  el.innerHTML = `${thumbs}
    <button type="button" class="pimg-add" data-action="pimg-add">
      <span class="plus">＋</span>上传产品图
    </button>`;
}

/* ---------------- Brief 表单选项 ---------------- */

export function renderBriefOptions(selected) {
  document.getElementById('styleGroup').innerHTML = Object.values(STYLE_DEFS)
    .map((s) => `<button type="button" class="chip ${s.id === selected.style ? 'is-active' : ''}" data-field="style" data-value="${s.id}" role="radio" aria-checked="${s.id === selected.style}">${s.label}</button>`)
    .join('');
  document.getElementById('durationGroup').innerHTML = Object.keys(DURATION_PLANS)
    .map((d) => `<button type="button" class="seg ${Number(d) === Number(selected.duration) ? 'is-active' : ''}" data-field="duration" data-value="${d}" role="radio">${d}s</button>`)
    .join('');
  document.getElementById('languageGroup').innerHTML = Object.entries(LANGUAGES)
    .map(([k, v]) => `<button type="button" class="seg ${k === selected.language ? 'is-active' : ''}" data-field="language" data-value="${k}" role="radio">${v}</button>`)
    .join('');
}

/* ---------------- 空状态 Hero ---------------- */

function heroHTML() {
  return `
  <section class="hero">
    <div class="hero-badge">✦ AI VIDEO AD GENERATOR</div>
    <h1>输入文案，一键生成<br>完整 AI 视频广告方案</h1>
    <p>粘贴一段产品介绍，AdCraft 自动完成文案润色、视频脚本、分镜设计、
       图片与视频提示词，并打包成可直接交付的方案。</p>
    <div class="hero-steps">
      <span class="hs">① Brief</span><span class="ha">→</span>
      <span class="hs">② 文案</span><span class="ha">→</span>
      <span class="hs">③ 脚本</span><span class="ha">→</span>
      <span class="hs">④ 分镜</span><span class="ha">→</span>
      <span class="hs">⑤ 图像 / 视频</span><span class="ha">→</span>
      <span class="hs">⑥ 导出</span>
    </div>
    <div class="hero-cta">
      <button class="btn btn-primary" data-action="focus-brief">开始创建方案</button>
      <button class="btn btn-ghost" data-action="load-demo">查看演示案例</button>
    </div>
  </section>`;
}

/* ---------------- 生成进度 ---------------- */

export const GEN_STAGES = [
  '解析 Brief，识别产品与人群',
  '润色广告文案，提炼卖点 / 痛点 / CTA',
  '编写视频脚本，规划叙事节奏',
  '拆分分镜，生成图片与视频提示词',
  '完成，整理方案',
];

export function genProgressHTML(stageIndex) {
  return `
  <section class="ws-section gen-progress" id="genProgress">
    <div class="gen-progress-head">
      <div class="gen-spinner"></div>
      <div>
        <div class="gen-title">AI 正在生成广告方案</div>
        <div class="gen-sub">通常需要几秒钟，请稍候…</div>
      </div>
    </div>
    <div class="gen-steps">
      ${GEN_STAGES.map((s, i) => `
        <div class="gen-step ${i < stageIndex ? 'is-done' : i === stageIndex ? 'is-doing' : ''}">
          <span class="gs-ic">${i < stageIndex ? '✓' : ''}</span>${s}
        </div>`).join('')}
    </div>
  </section>`;
}

export function updateGenProgress(stageIndex) {
  const el = document.getElementById('genProgress');
  if (!el) return;
  el.querySelectorAll('.gen-step').forEach((step, i) => {
    step.classList.toggle('is-done', i < stageIndex);
    step.classList.toggle('is-doing', i === stageIndex);
    step.querySelector('.gs-ic').textContent = i < stageIndex ? '✓' : '';
  });
}

/* ---------------- Section 01 文案策略 ---------------- */

function copySectionHTML(project) {
  const c = project.copy;
  return `
  <section class="ws-section" id="sec-copy">
    <div class="ws-head">
      <span class="ws-num">01</span>
      <div><h3>文案策略</h3><div class="ws-sub">润色后的广告文案 · ${esc(c.tone)}</div></div>
      <div class="ws-head-right">
        <button class="btn btn-xs" data-action="copy-text" data-copy="${esc(`${c.headline}\n\n${c.body}`)}">⧉ 复制文案</button>
      </div>
    </div>
    <div class="ws-body">
      <div class="copy-headline">${esc(c.headline)}</div>
      <div class="copy-body">${esc(c.body)}</div>
      <div class="copy-grid">
        <div class="copy-col c-sell"><h4>核心卖点</h4><ul>${c.sellingPoints.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
        <div class="copy-col c-pain"><h4>用户痛点</h4><ul>${c.painPoints.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
        <div class="copy-col c-cta"><h4>行动号召 CTA</h4>
          <div class="copy-cta-line">${esc(c.cta)}</div>
          <div class="copy-cta-sub">建议出现在片尾 3 秒 + 封面文案</div>
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------------- Section 02 视频脚本 ---------------- */

function scriptSectionHTML(project) {
  const s = project.script;
  return `
  <section class="ws-section" id="sec-script">
    <div class="ws-head">
      <span class="ws-num">02</span>
      <div><h3>视频脚本</h3><div class="ws-sub">${esc(s.title)}</div></div>
    </div>
    <div class="ws-body">
      <div class="script-meta">
        <span class="meta-chip">总时长 <b>${s.totalDuration}s</b></span>
        <span class="meta-chip">镜头 <b>${project.scenes.length}</b> 个</span>
        <span class="meta-chip">配音 <b>${esc(s.voice)}</b></span>
        <span class="meta-chip">音乐 <b>${esc(s.bgm)}</b></span>
      </div>
      <div class="script-logline">${esc(s.logline)}</div>
      <div class="script-table-wrap">
        <table class="script-table">
          <thead><tr><th>镜头</th><th>时长</th><th>画面</th><th>旁白</th><th>字幕</th><th>情绪</th><th>运镜</th></tr></thead>
          <tbody>
            ${project.scenes.map((sc) => `
              <tr>
                <td class="t-idx">${pad2(sc.index)} ${esc(sc.title)}</td>
                <td class="t-dur">${sc.duration}s</td>
                <td>${esc(sc.visual)}</td>
                <td class="t-narr">${esc(sc.narration)}</td>
                <td>${esc(sc.subtitle)}</td>
                <td class="t-dur">${esc(sc.emotion)}</td>
                <td class="t-dur">${esc(sc.camera)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  </section>`;
}

/* ---------------- Section 03 分镜卡片 ---------------- */

// 记住每张卡片提示词折叠区的展开状态（重渲染时保留）
const promptOpen = new Map();
export function isPromptOpen(sceneId, kind) { return !!promptOpen.get(`${sceneId}:${kind}`); }
export function togglePromptOpen(sceneId, kind) {
  const k = `${sceneId}:${kind}`;
  promptOpen.set(k, !promptOpen.get(k));
}

const MEDIA_SRC_LABEL = { upload: '已上传', product: '产品图', ai: 'AI 生成' };

function mediaHTML(scene, hasProductImages) {
  const img = scene.image;
  let inner = '';
  if (img.status === 'done' && img.url) {
    inner = `<img src="${img.url}" alt="Scene ${scene.index} 预览图" loading="lazy">
      <span class="media-src">${MEDIA_SRC_LABEL[img.source] || 'AI 生成'}</span>`;
    if (scene.video.status === 'done') {
      inner += `<div class="media-play"><span class="play-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5l11 6.5-11 6.5z"/></svg>
      </span></div>`;
    }
  } else if (img.status === 'generating') {
    inner = `<div class="media-state"><span class="ms-spin"></span>图片生成中…</div>`;
  } else if (img.status === 'failed') {
    inner = `<div class="media-state is-failed">✕ 图片生成失败，可重试</div>`;
  } else {
    inner = `<div class="media-state">暂无预览图 · 点击生成或上传</div>`;
  }
  return `
  <div class="scene-media">
    ${inner}
    <div class="media-actions">
      <button class="media-btn" data-action="regen-image" data-scene="${scene.id}" ${img.status === 'generating' ? 'disabled' : ''}>↻ ${img.status === 'done' ? '重新生成' : '生成图片'}</button>
      ${hasProductImages ? `<button class="media-btn" data-action="use-product-image" data-scene="${scene.id}">📷 用产品图</button>` : ''}
      <button class="media-btn" data-action="upload-image" data-scene="${scene.id}">⬆ 上传替换</button>
    </div>
  </div>`;
}

const VIDEO_BADGE = {
  idle: { cls: '', label: '视频未生成' },
  pending: { cls: 'v-pending', label: '排队中' },
  generating: { cls: 'v-generating', label: '视频生成中' },
  done: { cls: 'v-done', label: '视频已生成' },
  failed: { cls: 'v-failed', label: '生成失败' },
};

function footHTML(scene) {
  const v = scene.video;
  const badge = VIDEO_BADGE[v.status] || VIDEO_BADGE.idle;
  const busy = v.status === 'pending' || v.status === 'generating';
  const btnLabel = busy ? '生成中…' : v.status === 'failed' ? '↻ 重试' : v.status === 'done' ? '重新生成' : '▶ 生成视频';
  const label = v.status === 'generating' ? `${badge.label} ${v.progress}%` : badge.label;
  return `
  <div class="scene-foot">
    <span class="vbadge ${badge.cls}" title="${esc(v.error || '')}">${label}</span>
    ${busy ? `<div class="vprogress"><i style="width:${v.progress}%"></i></div>` : ''}
    <button class="btn btn-xs" data-action="gen-video" data-scene="${scene.id}" ${busy ? 'disabled' : ''}>${btnLabel}</button>
  </div>`;
}

function promptBlockHTML(scene, kind) {
  const isImage = kind === 'image';
  const text = isImage ? scene.imagePrompt : scene.videoPrompt;
  const open = isPromptOpen(scene.id, kind);
  return `
  <div class="prompt-block ${open ? 'is-open' : ''}" data-prompt-block="${kind}">
    <button class="prompt-head" data-action="toggle-prompt" data-scene="${scene.id}" data-kind="${kind}">
      ${isImage ? '🖼 图片提示词 IMAGE PROMPT' : '🎬 视频提示词 VIDEO PROMPT'}
      <span class="ph-caret">▾</span>
    </button>
    <div class="prompt-body">
      <div class="prompt-text">${esc(text)}</div>
      <button class="btn btn-xs" data-action="copy-text" data-copy="${esc(text)}">⧉ 复制提示词</button>
    </div>
  </div>`;
}

export function sceneCardInnerHTML(scene, project) {
  const hasProductImages = !!project?.brief?.productImages?.length;
  return `
  <div class="scene-top">
    <span class="scene-no">SCENE ${pad2(scene.index)}</span>
    <span class="scene-tag t-dur">${scene.duration}s</span>
    <span class="scene-tag">${esc(scene.title)}</span>
    <span class="scene-tag">情绪·${esc(scene.emotion)}</span>
    <span class="scene-tag">${esc(scene.camera)}</span>
  </div>
  ${mediaHTML(scene, hasProductImages)}
  <div class="scene-body">
    <div class="scene-row"><span class="sr-label">画面</span><span class="sr-val">${esc(scene.visual)}</span></div>
    <div class="scene-row sr-narr"><span class="sr-label">旁白</span><span class="sr-val">${esc(scene.narration)}</span></div>
    <div class="scene-sub">字幕：${esc(scene.subtitle)}</div>
    ${promptBlockHTML(scene, 'image')}
    ${promptBlockHTML(scene, 'video')}
  </div>
  ${footHTML(scene)}`;
}

function taskSummaryHTML(project) {
  const count = (st) => project.scenes.filter((s) => s.video.status === st).length;
  const imgDone = project.scenes.filter((s) => s.image.status === 'done').length;
  return `
  <div class="task-summary" id="taskSummary">
    <span class="ts-item">图片就绪 <span class="ts-num">${imgDone}/${project.scenes.length}</span></span>
    <span class="ts-item ti-done">视频完成 <span class="ts-num">${count('done')}</span></span>
    <span class="ts-item ti-generating">生成中 <span class="ts-num">${count('generating') + count('pending')}</span></span>
    <span class="ts-item ti-failed">失败 <span class="ts-num">${count('failed')}</span></span>
    <span class="ts-item">未开始 <span class="ts-num">${count('idle')}</span></span>
  </div>`;
}

function boardSectionHTML(project) {
  return `
  <section class="ws-section" id="sec-board">
    <div class="ws-head">
      <span class="ws-num">03</span>
      <div><h3>分镜 & 素材生产</h3><div class="ws-sub">逐镜头图片预览与视频生成任务</div></div>
      <div class="ws-head-right">
        <button class="btn btn-xs" data-action="gen-all-images">🖼 补全全部图片</button>
        <button class="btn btn-primary btn-xs" data-action="gen-all-videos">▶ 一键生成全部视频</button>
      </div>
    </div>
    ${taskSummaryHTML(project)}
    <div class="ws-body">
      <div class="board-grid">
        ${project.scenes.map((sc) => `<article class="scene-card" data-scene-card="${sc.id}">${sceneCardInnerHTML(sc, project)}</article>`).join('')}
      </div>
    </div>
  </section>`;
}

/* ---------------- Section 04 导出 ---------------- */

function exportSectionHTML() {
  return `
  <section class="ws-section" id="sec-export">
    <div class="ws-head">
      <span class="ws-num">04</span>
      <div><h3>导出交付</h3><div class="ws-sub">一键导出可直接发给甲方 / 制作团队的完整方案包</div></div>
      <div class="ws-head-right">
        <button class="btn btn-primary btn-sm" data-action="export-zip">📦 打包下载全部（ZIP）</button>
      </div>
    </div>
    <div class="ws-body">
      <div class="export-grid">
        ${EXPORT_FILES.map((f) => `
          <button class="export-card" data-action="export-file" data-key="${f.key}">
            <span class="export-ic e-${f.type}">${f.type.toUpperCase()}</span>
            <span><span class="export-name">${f.name}</span><br><span class="export-desc">${f.desc}</span></span>
          </button>`).join('')}
      </div>
    </div>
  </section>`;
}

/* ---------------- 工作区整体渲染 ---------------- */

export function renderWorkspace(project, { generating = false, stageIndex = 0 } = {}) {
  const ws = document.getElementById('workspace');
  if (generating) {
    ws.innerHTML = genProgressHTML(stageIndex);
    return;
  }
  if (!project || project.status !== 'ready') {
    ws.innerHTML = heroHTML();
    return;
  }
  ws.innerHTML = [
    copySectionHTML(project),
    scriptSectionHTML(project),
    boardSectionHTML(project),
    exportSectionHTML(),
  ].join('');
}

/** 局部更新：单张分镜卡片 + 任务汇总条 */
export function updateSceneCard(project, scene) {
  const card = document.querySelector(`[data-scene-card="${scene.id}"]`);
  if (card) card.innerHTML = sceneCardInnerHTML(scene, project);
  const summary = document.getElementById('taskSummary');
  if (summary) summary.outerHTML = taskSummaryHTML(project);
}
