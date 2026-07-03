/**
 * Tauri 桥接层
 * ============================
 * 所有与 Rust 后端的交互集中在这里，并为纯浏览器模式（npm run dev 不带壳）
 * 提供降级实现（localStorage / ZIP 下载），保证 Web 环境也能完整演示。
 */

import type { Project } from '../types';
import type { PackedFile } from './exporters';
import { makeZip } from './zip';

export const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(cmd, args);
}

/* ---------------- 项目持久化 ---------------- */

const LS_KEY = 'adcraft.lastProject';

export async function saveProject(project: Project): Promise<void> {
  if (isTauri) {
    await invoke('save_project', { project });
  } else {
    localStorage.setItem(LS_KEY, JSON.stringify(project));
  }
}

export async function loadLastProject(): Promise<Project | null> {
  try {
    if (isTauri) {
      return await invoke<Project | null>('load_last_project');
    }
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Project) : null;
  } catch {
    return null;
  }
}

/* ---------------- 导出 ---------------- */

/**
 * 导出项目包。
 * Tauri：弹目录选择框 → Rust 写盘 → 返回导出目录路径；
 * 浏览器：打成 ZIP 直接下载，返回 null。
 */
export async function exportProjectPackage(project: Project, files: PackedFile[]): Promise<string | null> {
  if (isTauri) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const dir = await open({ directory: true, title: '选择导出目录' });
    if (!dir || typeof dir !== 'string') return null;
    const outDir = await invoke<string>('export_project', {
      dir,
      folderName: (project.brief.productName || 'ad-campaign').replace(/[\\/:*?"<>|\s]+/g, '-') + '-广告方案',
      files,
    });
    // 导出完成后打开目录，方便甲方直接查看
    try {
      const { revealItemInDir } = await import('@tauri-apps/plugin-opener');
      await revealItemInDir(outDir);
    } catch { /* 打不开资源管理器不影响导出结果 */ }
    return outDir;
  }

  // 浏览器降级：ZIP 下载
  const zipFiles = files.map((f) => ({
    name: f.path,
    data: f.kind === 'base64' ? b64ToBytes(f.content) : f.content,
  }));
  const blob = makeZip(zipFiles);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(project.brief.productName || 'ad-campaign').replace(/[\\/:*?"<>|\s]+/g, '-')}-广告方案.zip`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  return null;
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/**
 * 导出单个文件。
 * Tauri：另存为对话框 → Rust 写盘，用户取消时返回 false；
 * 浏览器：直接触发下载，返回 null。
 */
export async function saveSingleFile(name: string, content: string): Promise<string | null | false> {
  if (isTauri) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const path = await save({ defaultPath: name, title: `导出 ${name}` });
    if (!path) return false;
    await invoke('save_text_file', { path, content });
    return path;
  }
  const blob = new Blob([content], { type: name.endsWith('.json') ? 'application/json;charset=utf-8' : 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  return null;
}

/* ---------------- 配置（API Key 等） ---------------- */

export interface ProviderConfig {
  active_providers: { text: string; image: string; video: string };
  providers: Record<string, Record<string, string>>;
}

export async function getConfig(): Promise<ProviderConfig | null> {
  if (!isTauri) return null;
  return invoke<ProviderConfig>('get_config');
}

export async function setConfig(config: ProviderConfig): Promise<void> {
  if (!isTauri) return;
  await invoke('set_config', { config });
}

/* ---------------- 真实 AI Provider 调用（预留） ---------------- */

/**
 * 走 Rust 侧 provider adapter 调真实 API（OpenAI / Runway / Kling / Pika /
 * Midjourney / 即梦）。Rust 实现见 src-tauri/src/providers.rs。
 * Mock 阶段前端不会调用此函数。
 */
export async function aiInvoke<T>(kind: 'text' | 'image' | 'video', op: string, payload: unknown): Promise<T> {
  if (!isTauri) throw new Error('浏览器模式仅支持 Mock 引擎');
  return invoke<T>('ai_invoke', { kind, op, payload });
}
