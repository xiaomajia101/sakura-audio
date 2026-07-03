/**
 * 内置演示案例：打开应用即可看到一套完整的 AI 视频广告生成结果。
 */

import type { Brief, ProductImage, Project } from '../types';
import { buildCopy, buildScript, mockImageDataUrl } from './content';
import { initSceneRuntime, PRODUCT_BEATS } from './pipeline';

export const DEMO_BRIEF: Omit<Brief, 'productImages'> = {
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

function demoProductSvg(variant: number): string {
  const bg = variant === 0 ? ['#1a2a4d', '#060b1c'] : ['#3a2a5d', '#0c0818'];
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

export function buildDemoProductImages(): ProductImage[] {
  return [0, 1].map((v) => ({
    id: `demo-pimg-${v + 1}`,
    name: `airsonic-pro-${v === 0 ? 'midnight' : 'violet'}.jpg`,
    url: demoProductSvg(v),
    enhancedUrl: demoProductSvg(v),
    status: 'enhanced',
  }));
}

/** 同步构建演示项目，并预置多种任务状态（完成 / 失败可重试 / 未开始） */
export function buildDemoProject(productImages: ProductImage[]): Project {
  const brief: Brief = {
    ...DEMO_BRIEF,
    productImages: productImages.map((p) => ({ url: p.enhancedUrl || p.url })),
  };
  const copy = buildCopy(brief);
  const { meta, scenes: scriptScenes } = buildScript(brief, copy);
  const scenes = scriptScenes.map((s) => initSceneRuntime(s, brief));

  for (const sc of scenes) {
    sc.image = { status: 'done', url: mockImageDataUrl(sc, brief), source: 'ai' };
  }
  if (brief.productImages.length) {
    let i = 0;
    for (const sc of scenes) {
      if (PRODUCT_BEATS.includes(sc.beat)) {
        sc.image = { status: 'done', url: brief.productImages[i % brief.productImages.length].url, source: 'product' };
        i++;
      }
    }
  }

  if (scenes[0]) scenes[0].video = { status: 'done', progress: 100, taskId: 'demo_1', url: 'mock://video/demo_1.mp4', error: null };
  if (scenes[1]) scenes[1].video = { status: 'done', progress: 100, taskId: 'demo_2', url: 'mock://video/demo_2.mp4', error: null };
  if (scenes[4]) scenes[4].video = { status: 'failed', progress: 0, taskId: 'demo_5', url: null, error: 'mock: 渲染节点超时（模拟失败，可重试）' };

  return {
    id: 'proj_demo',
    brief,
    copy,
    script: meta,
    scenes,
    status: 'ready',
    generatedAt: new Date().toISOString(),
  };
}

/** 载入演示后自动真实启动 mock 视频任务的镜头下标（展示实时进度条） */
export const DEMO_LIVE_SCENE_INDEX = 2;
