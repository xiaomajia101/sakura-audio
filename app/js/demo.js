/**
 * 内置演示案例
 * ============================
 * 打开页面即自动载入，让甲方无需任何操作就能看到一套完整的
 * AI 视频广告生成案例（文案 → 脚本 → 分镜 → 图片 → 视频任务）。
 */

import { buildCopy, buildScript, mockImageDataUrl } from './providers/mock.js';
import { initSceneRuntime } from './pipeline.js';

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
export function buildDemoProject() {
  const brief = { ...DEMO_BRIEF };
  const copy = buildCopy(brief);
  const script = buildScript(brief, copy);
  const scenes = script.scenes.map((s) => initSceneRuntime(s, brief));

  // 所有分镜图片就绪（mock 占位图）
  for (const sc of scenes) {
    sc.image = { status: 'done', url: mockImageDataUrl(sc, brief), source: 'ai' };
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
