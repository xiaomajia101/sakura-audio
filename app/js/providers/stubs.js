/**
 * 真实 Provider 预留桩（Stubs）
 * ============================
 * 每个桩都声明了自己的能力（kinds）与接入指引。接入步骤：
 *   1. 在 providers/index.js 的 PROVIDER_CONFIG 里填入 API Key / 端点
 *   2. 把下面对应 adapter 的方法替换为真实 API 调用（保持输入输出结构不变）
 *   3. 把 ready 改为 true，UI 的「模型引擎」面板会自动亮起
 *
 * 输入输出结构见 base.js 顶部的接口约定；参考实现见 mock.js。
 */

import { registerProvider, ProviderNotConfiguredError } from './base.js';
import { PROVIDER_CONFIG } from './config.js';

function notReady(name) {
  return () => { throw new ProviderNotConfiguredError(name); };
}

/** OpenAI —— 文案 / 脚本（Chat Completions or Responses API），也可做图（gpt-image） */
export const openaiProvider = registerProvider({
  id: 'openai',
  name: 'OpenAI GPT',
  kinds: ['text', 'image'],
  ready: false,
  docs: 'https://platform.openai.com/docs',
  get apiKey() { return PROVIDER_CONFIG.openai.apiKey; },
  generateCopy: notReady('OpenAI'),
  generateScript: notReady('OpenAI'),
  generateImage: notReady('OpenAI'),
  enhanceImage: notReady('OpenAI'),   // gpt-image 图片编辑：产品图修饰 / 去背 / 重打光
});

/** Midjourney —— 图片生成（经第三方代理 API） */
export const midjourneyProvider = registerProvider({
  id: 'midjourney',
  name: 'Midjourney',
  kinds: ['image'],
  ready: false,
  docs: 'https://docs.midjourney.com',
  get apiKey() { return PROVIDER_CONFIG.midjourney.apiKey; },
  generateImage: notReady('Midjourney'),
});

/** 即梦（Dreamina / 字节跳动）—— 图片 & 视频 */
export const jimengProvider = registerProvider({
  id: 'jimeng',
  name: '即梦 Dreamina',
  kinds: ['image', 'video'],
  ready: false,
  docs: 'https://www.volcengine.com/docs',
  get apiKey() { return PROVIDER_CONFIG.jimeng.apiKey; },
  generateImage: notReady('即梦'),
  enhanceImage: notReady('即梦'),     // 图生图：产品图风格化修饰
  createVideoTask: notReady('即梦'),
  getVideoTask: notReady('即梦'),
});

/** Runway —— 视频生成（Gen-3/Gen-4，图生视频） */
export const runwayProvider = registerProvider({
  id: 'runway',
  name: 'Runway',
  kinds: ['video'],
  ready: false,
  docs: 'https://docs.dev.runwayml.com',
  get apiKey() { return PROVIDER_CONFIG.runway.apiKey; },
  createVideoTask: notReady('Runway'),
  getVideoTask: notReady('Runway'),
});

/** Kling（可灵）—— 视频生成 */
export const klingProvider = registerProvider({
  id: 'kling',
  name: 'Kling 可灵',
  kinds: ['video'],
  ready: false,
  docs: 'https://app.klingai.com/dev',
  get apiKey() { return PROVIDER_CONFIG.kling.apiKey; },
  createVideoTask: notReady('Kling'),
  getVideoTask: notReady('Kling'),
});

/** Pika —— 视频生成 */
export const pikaProvider = registerProvider({
  id: 'pika',
  name: 'Pika',
  kinds: ['video'],
  ready: false,
  docs: 'https://pika.art',
  get apiKey() { return PROVIDER_CONFIG.pika.apiKey; },
  createVideoTask: notReady('Pika'),
  getVideoTask: notReady('Pika'),
});
