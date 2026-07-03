/**
 * Provider Adapter 基础定义
 * ============================
 * 所有 AI 能力（文案 / 脚本 / 图片 / 视频）都通过 Provider Adapter 调用。
 * 后续接入真实 API（OpenAI、Runway、Kling、Pika、Midjourney、即梦等）时，
 * 只需实现下面的接口并在 providers/index.js 里注册，UI 层零改动。
 *
 * ── 接口约定 ──────────────────────────────────────────────
 *
 * TextProvider（文案 & 脚本）
 *   async generateCopy(brief)            -> CopyResult
 *   async generateScript(brief, copy)    -> ScriptResult
 *
 * ImageProvider（分镜图片）
 *   async generateImage(prompt, options) -> { url, meta? }
 *     options: { sceneIndex, aspectRatio, style }
 *   async enhanceImage(image, options)   -> { url, meta? }
 *     对甲方上传的产品图做 AI 修饰（调色 / 去背 / 补光 / 风格统一），
 *     image 为 data URL 或 http(s) 地址，options: { style, brief }
 *     真实接入可对接 OpenAI gpt-image 编辑、即梦图生图等
 *
 * VideoProvider（分镜视频，异步任务模型）
 *   async createVideoTask(prompt, image, options) -> { taskId }
 *   async getVideoTask(taskId)                    -> VideoTaskStatus
 *     VideoTaskStatus: { taskId, status: 'pending'|'generating'|'done'|'failed',
 *                        progress: 0-100, url?, error? }
 *
 * 每个 Provider 还需声明元信息：
 *   { id, name, kinds: ['text'|'image'|'video'], ready: boolean }
 *
 * API Key 配置：见 providers/index.js 中的 PROVIDER_CONFIG。
 * ──────────────────────────────────────────────────────────
 */

const registry = new Map();

/** 注册一个 provider 实例 */
export function registerProvider(provider) {
  if (!provider?.id) throw new Error('Provider 必须包含 id');
  registry.set(provider.id, provider);
  return provider;
}

/** 按 id 获取 provider */
export function getProvider(id) {
  const p = registry.get(id);
  if (!p) throw new Error(`Provider 未注册: ${id}`);
  return p;
}

/** 按能力类型列出所有 provider（用于设置界面） */
export function listProviders(kind) {
  const all = [...registry.values()];
  return kind ? all.filter((p) => p.kinds.includes(kind)) : all;
}

/** 未接入真实 API 时抛出的统一错误 */
export class ProviderNotConfiguredError extends Error {
  constructor(providerName) {
    super(`${providerName} 尚未接入。请在 app/js/providers/index.js 的 PROVIDER_CONFIG 中配置 API Key，并完成对应 adapter 的实现。`);
    this.name = 'ProviderNotConfiguredError';
  }
}
