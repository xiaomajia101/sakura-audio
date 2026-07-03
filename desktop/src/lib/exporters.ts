/**
 * 导出文件内容生成器：script.md / storyboard.json / image_prompts.md /
 * video_prompts.md / client_brief.md。
 * 文件写盘由 Rust 完成（Tauri 模式），浏览器模式降级为 ZIP 下载。
 */

import type { Project } from '../types';
import { LANGUAGES, STYLE_DEFS } from './content';

const pad2 = (n: number) => String(n).padStart(2, '0');

function briefMeta(project: Project) {
  const b = project.brief;
  return {
    product: b.productName || '未命名产品',
    audience: b.audience || '未指定',
    style: STYLE_DEFS[b.style].label,
    duration: `${b.duration}s`,
    language: LANGUAGES[b.language],
    date: new Date(project.generatedAt).toLocaleString('zh-CN'),
  };
}

export function exportScriptMd(project: Project): string {
  const m = briefMeta(project);
  const s = project.script;
  const cell = (t: unknown) => String(t ?? '').replace(/\|/g, '\\|').replace(/\n+/g, ' ');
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
    ...project.scenes.map((sc) =>
      `| ${pad2(sc.index)} ${sc.title} | ${sc.duration}s | ${cell(sc.visual)} | ${cell(sc.narration)} | ${cell(sc.subtitle)} | ${sc.emotion} | ${sc.camera} |`),
    '',
    '## 完整旁白',
    '',
    ...project.scenes.flatMap((sc) => [`${pad2(sc.index)}. ${sc.narration}`, '']),
  ];
  return lines.join('\n');
}

export function exportStoryboardJson(project: Project): string {
  return JSON.stringify({
    meta: {
      generator: 'AdCraft Studio Desktop',
      version: 1,
      generatedAt: project.generatedAt,
      // 产品图为 data URL 体积大，JSON 只记数量；图片本体见导出目录 assets/
      brief: { ...project.brief, productImages: undefined, productImageCount: project.brief.productImages.length },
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
  }, null, 2);
}

export function exportImagePromptsMd(project: Project): string {
  const m = briefMeta(project);
  return [
    `# 图片生成提示词 · ${m.product}`,
    '',
    `> 适用于 Midjourney / 即梦 / DALL·E / Stable Diffusion 等文生图模型 ｜ 画幅 16:9`,
    '',
    ...project.scenes.flatMap((sc) => [
      `## Scene ${pad2(sc.index)} · ${sc.title}（${sc.duration}s）`, '', '```', sc.imagePrompt, '```', '',
    ]),
  ].join('\n');
}

export function exportVideoPromptsMd(project: Project): string {
  const m = briefMeta(project);
  return [
    `# 视频生成提示词 · ${m.product}`,
    '',
    `> 适用于 Runway / Kling 可灵 / Pika / 即梦 等图生视频模型 ｜ 建议以对应分镜图片作为首帧输入`,
    '',
    ...project.scenes.flatMap((sc) => [
      `## Scene ${pad2(sc.index)} · ${sc.title}（${sc.duration}s）`,
      '',
      `- 镜头运动：${sc.camera}`,
      `- 情绪基调：${sc.emotion}`,
      '',
      '```', sc.videoPrompt, '```', '',
    ]),
  ].join('\n');
}

export function exportClientBriefMd(project: Project): string {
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
    ...(project.brief.productImages.length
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

/* ---------------- 导出清单 ---------------- */

export interface ExportEntry {
  key: string;
  name: string;
  desc: string;
  type: 'md' | 'json';
  build: (p: Project) => string;
}

export const EXPORT_FILES: ExportEntry[] = [
  { key: 'script', name: 'script.md', desc: '完整视频脚本', type: 'md', build: exportScriptMd },
  { key: 'storyboard', name: 'storyboard.json', desc: '结构化分镜数据', type: 'json', build: exportStoryboardJson },
  { key: 'imagePrompts', name: 'image_prompts.md', desc: '各分镜图片提示词', type: 'md', build: exportImagePromptsMd },
  { key: 'videoPrompts', name: 'video_prompts.md', desc: '各分镜视频提示词', type: 'md', build: exportVideoPromptsMd },
  { key: 'clientBrief', name: 'client_brief.md', desc: '甲方确认单', type: 'md', build: exportClientBriefMd },
];

/** 导出包完整文件列表（含分镜图 / 产品图，供 Rust 写盘或打 ZIP） */
export interface PackedFile {
  path: string;
  kind: 'text' | 'base64';
  content: string;
}

function dataUrlParts(url: string): { base64: string; ext: string } | null {
  const m = url.match(/^data:([^;,]+)(;base64)?,(.*)$/s);
  if (!m) return null;
  const [, mime, isB64, body] = m;
  const ext = mime.includes('png') ? 'png' : mime.includes('jpeg') ? 'jpg' : mime.includes('svg') ? 'svg' : 'bin';
  if (isB64) return { base64: body, ext };
  // 非 base64（如 URL-encoded SVG）→ 转 base64
  const text = decodeURIComponent(body);
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return { base64: btoa(bin), ext };
}

export function packProjectFiles(project: Project): PackedFile[] {
  const files: PackedFile[] = EXPORT_FILES.map((f) => ({ path: f.name, kind: 'text', content: f.build(project) }));
  for (const sc of project.scenes) {
    if (sc.image.status === 'done' && sc.image.url?.startsWith('data:')) {
      const p = dataUrlParts(sc.image.url);
      if (p) files.push({ path: `images/scene-${pad2(sc.index)}.${p.ext}`, kind: 'base64', content: p.base64 });
    }
  }
  project.brief.productImages.forEach((img, i) => {
    if (img.url.startsWith('data:')) {
      const p = dataUrlParts(img.url);
      if (p) files.push({ path: `assets/product-${pad2(i + 1)}.${p.ext}`, kind: 'base64', content: p.base64 });
    }
  });
  return files;
}
