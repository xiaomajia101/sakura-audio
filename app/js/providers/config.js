/**
 * ★ API Key 与 Provider 配置（接入真实 API 的入口）★
 * ====================================================
 * 后续接入真实服务时，在这里填入各家的 API Key / 端点。
 *
 * 注意：这是纯前端项目，Key 写在前端会暴露给访问者。
 * 生产环境请把真实调用放到你自己的后端代理（例如
 * Cloudflare Worker / 云函数），前端 adapter 只请求代理地址。
 */

export const PROVIDER_CONFIG = {
  openai:     { apiKey: '', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o' },
  midjourney: { apiKey: '', baseUrl: '' },
  jimeng:     { apiKey: '', accessKey: '', secretKey: '' },
  runway:     { apiKey: '', baseUrl: 'https://api.dev.runwayml.com/v1' },
  kling:      { apiKey: '', accessKey: '', secretKey: '' },
  pika:       { apiKey: '' },
};

/** 当前生效的 provider 选择（按能力）。接好真实 API 后改这里即可切换。 */
export const ACTIVE_PROVIDERS = {
  text: 'mock',
  image: 'mock',
  video: 'mock',
};
