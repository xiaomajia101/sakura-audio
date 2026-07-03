/**
 * 前端 Provider Adapter 层
 * ============================
 * MVP 阶段所有能力由 Mock Provider 在前端完成（演示零延迟依赖）。
 * 真实 API 接入时有两条路径：
 *   1.（推荐）走 Rust 侧 adapter：src-tauri/src/providers.rs —— 避免 CORS、
 *      API Key 不进前端。前端通过 aiInvoke()（见 tauri.ts）调用。
 *   2. 纯前端 fetch：实现下方 AIProvider 接口并注册。
 * 配置入口：应用配置目录中的 config.json（由 Rust 读写，见 commands.rs）。
 */

import type { Brief, CopyResult, ScriptMeta, ScriptScene, StyleId, VideoTaskState } from '../types';
import { buildCopy, buildScript, mockImageDataUrl, STYLE_DEFS } from './content';

export type ProviderKind = 'text' | 'image' | 'video';

export interface ProviderInfo {
  id: string;
  name: string;
  kinds: ProviderKind[];
  ready: boolean;
  note?: string;
}

/** 完整 provider 接口（按 kinds 声明实现子集） */
export interface AIProvider extends ProviderInfo {
  generateCopy?(brief: Brief): Promise<CopyResult>;
  generateScript?(brief: Brief, copy: CopyResult): Promise<{ meta: ScriptMeta; scenes: ScriptScene[] }>;
  generateImage?(prompt: string, options: { scene: ScriptScene; brief: Brief }): Promise<{ url: string }>;
  /** 产品图 AI 修饰（调色 / 去背 / 补光 / 风格统一） */
  enhanceImage?(image: string, options: { style: StyleId }): Promise<{ url: string }>;
  createVideoTask?(prompt: string, image: string | null, options: { sceneIndex: number; duration: number; isRetry?: boolean }): Promise<{ taskId: string }>;
  getVideoTask?(taskId: string): Promise<VideoTaskState>;
}

/* ---------------- Mock Provider ---------------- */

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Canvas 商业调色：按视频风格叠色 + 提对比 + 暗角（mock 的「AI 修饰」） */
function gradeImage(imageUrl: string, style: StyleId): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 1600 / img.naturalWidth);
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        const ctx = c.getContext('2d')!;
        ctx.filter = 'contrast(1.08) saturate(1.16) brightness(1.04)';
        ctx.drawImage(img, 0, 0, c.width, c.height);
        ctx.filter = 'none';

        const [c1, c2] = STYLE_DEFS[style].grad;
        const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
        grad.addColorStop(0, c1);
        grad.addColorStop(1, c2);
        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, c.width, c.height);

        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        const r = Math.hypot(c.width, c.height) / 2;
        const vg = ctx.createRadialGradient(c.width / 2, c.height / 2, r * 0.55, c.width / 2, c.height / 2, r * 1.05);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(0,0,0,0.30)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, c.width, c.height);

        resolve(c.toDataURL('image/jpeg', 0.92));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error('图片加载失败，无法修饰'));
    img.src = imageUrl;
  });
}

/** Mock 视频任务状态机 */
interface MockTask { taskId: string; status: VideoTaskState['status']; progress: number; url: string | null; error: string | null; retried: boolean; }
const videoTasks = new Map<string, MockTask>();
let taskSeq = 0;

function advanceTask(taskId: string) {
  const t = videoTasks.get(taskId);
  if (!t || t.status === 'done' || t.status === 'failed') return;
  if (t.status === 'pending') {
    t.status = 'generating';
    t.progress = 4;
  } else if (t.status === 'generating') {
    t.progress = Math.min(100, t.progress + rand(9, 22));
    if (t.progress >= 100) {
      if (Math.random() < 0.12 && !t.retried) {
        t.status = 'failed';
        t.progress = 0;
        t.error = 'mock: 渲染节点超时（模拟失败，可重试）';
      } else {
        t.status = 'done';
        t.progress = 100;
        t.url = `mock://video/${taskId}.mp4`;
      }
      return;
    }
  }
  setTimeout(() => advanceTask(taskId), rand(420, 900));
}

export const mockProvider: AIProvider = {
  id: 'mock',
  name: 'AdCraft Mock Engine',
  kinds: ['text', 'image', 'video'],
  ready: true,

  async generateCopy(brief) {
    await delay(rand(500, 900));
    return buildCopy(brief);
  },

  async generateScript(brief, copy) {
    await delay(rand(650, 1100));
    return buildScript(brief, copy);
  },

  async generateImage(_prompt, { scene, brief }) {
    await delay(rand(500, 1300));
    return { url: mockImageDataUrl(scene, brief) };
  },

  async enhanceImage(image, { style }) {
    await delay(rand(700, 1400));
    return { url: await gradeImage(image, style) };
  },

  async createVideoTask(_prompt, _image, options) {
    const taskId = `mock_v${++taskSeq}_${Date.now().toString(36)}`;
    videoTasks.set(taskId, { taskId, status: 'pending', progress: 0, url: null, error: null, retried: !!options.isRetry });
    setTimeout(() => advanceTask(taskId), rand(500, 1200));
    return { taskId };
  },

  async getVideoTask(taskId) {
    const t = videoTasks.get(taskId);
    if (!t) return { taskId, status: 'failed', progress: 0, error: 'task not found' };
    return { taskId, status: t.status, progress: Math.round(t.progress), url: t.url, error: t.error };
  },
};

/* ---------------- 真实 Provider 目录（UI 展示 + Rust 侧对应） ---------------- */

export const PROVIDER_CATALOG: ProviderInfo[] = [
  mockProvider,
  { id: 'openai', name: 'OpenAI GPT', kinds: ['text', 'image'], ready: false, note: '文案脚本 / gpt-image 修图' },
  { id: 'midjourney', name: 'Midjourney', kinds: ['image'], ready: false, note: '分镜图片' },
  { id: 'jimeng', name: '即梦 Dreamina', kinds: ['image', 'video'], ready: false, note: '图片 / 图生视频' },
  { id: 'runway', name: 'Runway', kinds: ['video'], ready: false, note: 'Gen-4 图生视频' },
  { id: 'kling', name: 'Kling 可灵', kinds: ['video'], ready: false, note: '图生视频' },
  { id: 'pika', name: 'Pika', kinds: ['video'], ready: false, note: '图生视频' },
];

/** 当前生效的 provider（MVP 固定 mock；接入真实 API 后改为读取 config.json） */
export function activeProvider(_kind: ProviderKind): AIProvider {
  return mockProvider;
}
