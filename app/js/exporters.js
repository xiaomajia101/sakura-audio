/**
 * 导出模块
 * ============================
 * 生成 script.md / storyboard.json / image_prompts.md /
 * video_prompts.md / client_brief.md，并支持一键打包 ZIP。
 */

import { makeZip } from './zip.js';
import { STYLE_DEFS, DURATION_PLANS, LANGUAGES } from './providers/index.js';

const pad2 = (n) => String(n).padStart(2, '0');

function briefMeta(project) {
  const b = project.brief;
  const S = STYLE_DEFS[b.style] || {};
  return {
    product: b.productName || '未命名产品',
    audience: b.audience || '未指定',
    style: S.label || b.style,
    duration: `${b.duration}s`,
    language: LANGUAGES[b.language] || b.language,
    date: new Date(project.generatedAt || Date.now()).toLocaleString('zh-CN'),
  };
}

/* ---------------- script.md ---------------- */

export function exportScriptMd(project) {
  const m = briefMeta(project);
  const s = project.script;
  const lines = [
    `# ${s.title}`,
    '',
    `> 产品：${m.product} ｜ 目标用户：${m.audience} ｜ 风格：${m.style} ｜ 时长：${m.duration} ｜ 语言：${m.language}`,
    `> 生成时间：${m.date} ｜ 引擎：AdCraft Studio`,
    '',
    '## 创意概述',
    '',
    s.logline,
    '',
    `- **配音建议**：${s.voice}`,
    `- **音乐建议**：${s.bgm}`,
    `- **总时长**：${s.totalDuration}s，共 ${project.scenes.length} 个镜头`,
    '',
    '## 分镜脚本',
    '',
    '| 镜头 | 时长 | 画面描述 | 旁白 | 字幕 | 情绪 | 镜头运动 |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const sc of project.scenes) {
    const cell = (t) => String(t || '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');
    lines.push(`| ${pad2(sc.index)} ${sc.title} | ${sc.duration}s | ${cell(sc.visual)} | ${cell(sc.narration)} | ${cell(sc.subtitle)} | ${sc.emotion} | ${sc.camera} |`);
  }
  lines.push('', '## 完整旁白', '');
  for (const sc of project.scenes) lines.push(`${pad2(sc.index)}. ${sc.narration}`, '');
  return lines.join('\n');
}

/* ---------------- storyboard.json ---------------- */

export function exportStoryboardJson(project) {
  const data = {
    meta: {
      generator: 'AdCraft Studio',
      version: 1,
      generatedAt: project.generatedAt,
      // 产品图为 data URL，体积大，JSON 里只记数量；图片本体见 ZIP 包 assets/
      brief: { ...project.brief, productImages: undefined, productImageCount: project.brief.productImages?.length || 0 },
    },
    copy: project.copy,
    script: project.script,
    scenes: project.scenes.map((sc) => ({
      index: sc.index,
      title: sc.title,
      beat: sc.beat,
      duration: sc.duration,
      visual: sc.visual,
      narration: sc.narration,
      subtitle: sc.subtitle,
      emotion: sc.emotion,
      camera: sc.camera,
      imagePrompt: sc.imagePrompt,
      videoPrompt: sc.videoPrompt,
      imageStatus: sc.image.status,
      imageSource: sc.image.source,
      videoStatus: sc.video.status,
    })),
  };
  return JSON.stringify(data, null, 2);
}

/* ---------------- image_prompts.md ---------------- */

export function exportImagePromptsMd(project) {
  const m = briefMeta(project);
  const lines = [
    `# 图片生成提示词 · ${m.product}`,
    '',
    `> 适用于 Midjourney / 即梦 / DALL·E / Stable Diffusion 等文生图模型 ｜ 画幅 16:9`,
    '',
  ];
  for (const sc of project.scenes) {
    lines.push(`## Scene ${pad2(sc.index)} · ${sc.title}（${sc.duration}s）`, '', '```', sc.imagePrompt, '```', '');
  }
  return lines.join('\n');
}

/* ---------------- video_prompts.md ---------------- */

export function exportVideoPromptsMd(project) {
  const m = briefMeta(project);
  const lines = [
    `# 视频生成提示词 · ${m.product}`,
    '',
    `> 适用于 Runway / Kling 可灵 / Pika / 即梦 等图生视频模型 ｜ 建议以对应分镜图片作为首帧输入`,
    '',
  ];
  for (const sc of project.scenes) {
    lines.push(
      `## Scene ${pad2(sc.index)} · ${sc.title}（${sc.duration}s）`,
      '',
      `- 镜头运动：${sc.camera}`,
      `- 情绪基调：${sc.emotion}`,
      '',
      '```', sc.videoPrompt, '```', '',
    );
  }
  return lines.join('\n');
}

/* ---------------- client_brief.md ---------------- */

export function exportClientBriefMd(project) {
  const m = briefMeta(project);
  const c = project.copy;
  return [
    `# 广告方案确认单 · ${m.product}`,
    '',
    `**提交方**：AdCraft Studio ｜ **日期**：${m.date}`,
    '',
    '## 一、项目概况',
    '',
    `| 项目 | 内容 |`,
    `| --- | --- |`,
    `| 产品 / 服务 | ${m.product} |`,
    `| 目标用户 | ${m.audience} |`,
    `| 视频风格 | ${m.style} |`,
    `| 成片时长 | ${m.duration} |`,
    `| 交付语言 | ${m.language} |`,
    `| 分镜数量 | ${project.scenes.length} 个镜头 |`,
    ...(project.brief.productImages?.length
      ? [`| 产品图片 | ${project.brief.productImages.length} 张（甲方提供，已 AI 修饰并用于分镜/视频生成） |`]
      : []),
    '',
    '## 二、核心文案',
    '',
    `**主标题**：${c.headline}`,
    '',
    c.body,
    '',
    '### 核心卖点',
    ...c.sellingPoints.map((s) => `- ${s}`),
    '',
    '### 用户痛点',
    ...c.painPoints.map((s) => `- ${s}`),
    '',
    `### 行动号召（CTA）`,
    '',
    `> ${c.cta}`,
    '',
    '## 三、原始需求（甲方输入）',
    '',
    '```',
    project.brief.rawText || '（空）',
    '```',
    '',
    '## 四、交付物清单',
    '',
    '- [x] 润色后广告文案（本文档）',
    '- [x] 完整视频脚本（script.md）',
    '- [x] 分镜数据（storyboard.json）',
    '- [x] 图片生成提示词（image_prompts.md）',
    '- [x] 视频生成提示词（video_prompts.md）',
    '- [ ] 分镜图片成片（待生产确认）',
    '- [ ] 视频成片（待生产确认）',
    '',
    '---',
    '',
    '*本方案由 AdCraft Studio 自动生成，确认无误后即可进入图片 / 视频生产环节。*',
  ].join('\n');
}

/* ---------------- 下载工具 ---------------- */

function downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}

export const EXPORT_FILES = [
  { key: 'script', name: 'script.md', desc: '完整视频脚本', type: 'md', build: exportScriptMd },
  { key: 'storyboard', name: 'storyboard.json', desc: '结构化分镜数据', type: 'json', build: exportStoryboardJson },
  { key: 'imagePrompts', name: 'image_prompts.md', desc: '各分镜图片提示词', type: 'md', build: exportImagePromptsMd },
  { key: 'videoPrompts', name: 'video_prompts.md', desc: '各分镜视频提示词', type: 'md', build: exportVideoPromptsMd },
  { key: 'clientBrief', name: 'client_brief.md', desc: '甲方确认单', type: 'md', build: exportClientBriefMd },
];

export function downloadExportFile(project, key) {
  const f = EXPORT_FILES.find((x) => x.key === key);
  if (!f) return;
  const mime = f.type === 'json' ? 'application/json' : 'text/markdown';
  downloadBlob(new Blob([f.build(project)], { type: `${mime};charset=utf-8` }), f.name);
}

/** 数据 URL 转字节（用于把分镜图一并打进 ZIP） */
function dataUrlToBytes(url) {
  const [head, body] = url.split(',');
  if (/;base64/.test(head)) {
    const bin = atob(body);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, ext: head.includes('image/png') ? 'png' : head.includes('image/jpeg') ? 'jpg' : 'bin' };
  }
  return { bytes: new TextEncoder().encode(decodeURIComponent(body)), ext: 'svg' };
}

export function downloadProjectZip(project) {
  const files = EXPORT_FILES.map((f) => ({ name: f.name, data: f.build(project) }));
  for (const sc of project.scenes) {
    if (sc.image.status === 'done' && sc.image.url?.startsWith('data:')) {
      try {
        const { bytes, ext } = dataUrlToBytes(sc.image.url);
        files.push({ name: `images/scene-${pad2(sc.index)}.${ext}`, data: bytes });
      } catch { /* 跳过无法解析的图片 */ }
    }
  }
  // 甲方产品图（已修饰）一并打包
  (project.brief.productImages || []).forEach((p, i) => {
    if (p.url?.startsWith('data:')) {
      try {
        const { bytes, ext } = dataUrlToBytes(p.url);
        files.push({ name: `assets/product-${pad2(i + 1)}.${ext}`, data: bytes });
      } catch { /* 跳过 */ }
    }
  });
  const name = (project.brief.productName || 'ad-campaign').replace(/[\\/:*?"<>|\s]+/g, '-');
  downloadBlob(makeZip(files), `${name}-广告方案.zip`);
}
