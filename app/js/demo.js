/**
 * 内置演示案例
 * ============================
 * 打开页面即自动载入，让甲方无需任何操作就能看到一套完整的
 * AI 视频广告生成案例（文案 → 脚本 → 分镜 → 图片 → 视频任务）。
 */

import { buildCopy, buildScript, mockImageDataUrl } from './providers/mock.js';
import { initSceneRuntime, PRODUCT_BEATS } from './pipeline.js';

/** 演示用「产品图」：SVG 绘制的耳机渲染图（模拟甲方上传并已 AI 修饰） */
function demoProductSvg(variant) {
  const bg = variant === 0
    ? ['#1a2a4d', '#060b1c']
    : ['#3a2a5d', '#0c0818'];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 900 900">
  <defs>
    <linearGradient id="b" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/>
    </linearGradient>
    <linearGradient id="m" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#e8ecf8"/><stop offset="1" stop-color="#8a93b8"/>
    </linearGradient>
    <radialGradient id="hl" cx="0.35" cy="0.25" r="0.8">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.20"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="900" height="900" fill="url(#b)"/>
  <rect width="900" height="900" fill="url(#hl)"/>
  <ellipse cx="450" cy="760" rx="260" ry="34" fill="#000" opacity="0.35"/>
  <path d="M250 470 a200 210 0 0 1 400 0" fill="none" stroke="url(#m)" stroke-width="46" stroke-linecap="round"/>
  <rect x="206" y="450" width="110" height="230" rx="52" fill="url(#m)"/>
  <rect x="584" y="450" width="110" height="230" rx="52" fill="url(#m)"/>
  <rect x="224" y="472" width="74" height="186" rx="37" fill="#10162c"/>
  <rect x="602" y="472" width="74" height="186" rx="37" fill="#10162c"/>
  <circle cx="261" cy="565" r="13" fill="#22d3ee" opacity="0.9"/>
  <circle cx="639" cy="565" r="13" fill="#7c5cff" opacity="0.9"/>
  <text x="450" y="850" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" letter-spacing="6" fill="#ffffff" opacity="0.5">AIRSONIC PRO · ${variant === 0 ? 'MIDNIGHT' : 'VIOLET'}</text>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function buildDemoProductImages() {
  return [0, 1].map((v) => ({
    id: `demo-pimg-${v + 1}`,
    name: `airsonic-pro-${v === 0 ? 'midnight' : 'violet'}.jpg`,
    url: demoProductSvg(v),
    enhancedUrl: demoProductSvg(v),
    status: 'enhanced',
  }));
}

export const DEMO_BRIEF = {
  productName: '声岛 AirSonic Pro 降噪耳机',
  rawText:
    '声岛 AirSonic Pro 是一款旗舰级主动降噪耳机，搭载自研 SoundIsle 3.0 芯片，降噪深度达 52dB。' +
    '支持 LDAC 高清音频与空间音频，10mm 镀铍振膜让声音通透有层次。' +
    '单次续航 12 小时，搭配充电仓最长可用 48 小时，支持无线充电。' +
    'IP55 防尘防水，通勤、办公、运动都能安心使用。' +
    '现在下单立减 300 元，还赠送定制皮质保护套。',
  audience: '25-38 岁通勤上班族与差旅人群',
  style: 'tech',
  duration: 30,
  language: 'zh',
};

/**
 * 同步构建演示项目（直接调用 mock 的纯函数，跳过模拟延时），
 * 并预置多种任务状态便于演示：已完成 / 失败可重试 / 未开始。
 * 其中一个镜头由 main.js 在载入后真实启动 mock 视频任务，
 * 打开页面就能看到进度条动起来。
 */
export function buildDemoProject(productImages = []) {
  const brief = {
    ...DEMO_BRIEF,
    productImages: productImages.map((p) => ({ url: p.enhancedUrl || p.url })),
  };
  const copy = buildCopy(brief);
  const script = buildScript(brief, copy);
  const scenes = script.scenes.map((s) => initSceneRuntime(s, brief));

  // 所有分镜图片就绪（mock 占位图）
  for (const sc of scenes) {
    sc.image = { status: 'done', url: mockImageDataUrl(sc, brief), source: 'ai' };
  }

  // 产品图填入产品强相关镜头（与正式生成流程一致）
  if (brief.productImages.length) {
    let i = 0;
    for (const sc of scenes) {
      if (PRODUCT_BEATS.includes(sc.beat)) {
        sc.image = { status: 'done', url: brief.productImages[i % brief.productImages.length].url, source: 'product' };
        i++;
      }
    }
  }

  // 预置视频任务状态：完成 ×2、失败 ×1，其余未开始
  if (scenes[0]) scenes[0].video = { status: 'done', progress: 100, taskId: 'demo_1', url: 'mock://video/demo_1.mp4', error: null };
  if (scenes[1]) scenes[1].video = { status: 'done', progress: 100, taskId: 'demo_2', url: 'mock://video/demo_2.mp4', error: null };
  if (scenes[4]) scenes[4].video = { status: 'failed', progress: 0, taskId: 'demo_5', url: null, error: 'mock: 渲染节点超时（模拟失败，可重试）' };

  return {
    brief,
    copy,
    script: { ...script, scenes: undefined },
    scenes,
    status: 'ready',
    generatedAt: new Date().toISOString(),
  };
}

/** 载入演示后自动启动视频任务的镜头下标（展示实时进度） */
export const DEMO_LIVE_SCENE_INDEX = 2;
