/**
 * 生成编排 Pipeline：Brief → 文案 → 脚本 → 分镜 → 提示词
 */

import type { Brief, Project, Scene, ScriptScene, VideoStatus } from '../types';
import { STYLE_DEFS } from './content';
import { activeProvider } from './providers';

/** 产品图会自动分配到这些叙事节拍（产品强相关镜头） */
export const PRODUCT_BEATS = ['reveal', 'feature', 'feature2', 'cta'];

const usesProductImage = (scene: ScriptScene, brief: Brief) =>
  brief.productImages.length > 0 && PRODUCT_BEATS.includes(scene.beat);

export function buildImagePrompt(scene: ScriptScene, brief: Brief): string {
  const S = STYLE_DEFS[brief.style];
  const subject = brief.productName ? `featuring the product "${brief.productName}"` : 'product-centric composition';
  return [
    scene.visual,
    subject,
    usesProductImage(scene, brief)
      ? 'use the provided product photo as the main subject reference, keep the product identity and details consistent'
      : null,
    S.imageStyle,
    '16:9 cinematic composition, commercial advertising still, ultra detailed, professional color grading, 8k',
    '--no watermark, text, logo distortion',
  ].filter(Boolean).join(', ');
}

export function buildVideoPrompt(scene: ScriptScene, brief: Brief): string {
  const S = STYLE_DEFS[brief.style];
  return [
    `Animate this storyboard frame: ${scene.visual}`,
    usesProductImage(scene, brief)
      ? 'use the input image as the first frame, preserve the product appearance exactly'
      : null,
    `ad copy guidance (voiceover): "${scene.narration}"`,
    `camera: ${scene.cameraEn}`,
    S.motionStyle,
    `duration ${scene.duration}s, 16:9, 24fps`,
    'seamless natural motion, no morphing artifacts, commercial grade quality',
  ].filter(Boolean).join(', ');
}

export function initSceneRuntime(scene: ScriptScene, brief: Brief): Scene {
  return {
    ...scene,
    id: `scene-${scene.index}`,
    imagePrompt: buildImagePrompt(scene, brief),
    videoPrompt: buildVideoPrompt(scene, brief),
    image: { status: 'empty', url: null, source: null },
    video: { status: 'idle', progress: 0, taskId: null, url: null, error: null },
  };
}

/* ---------------- 主流程 ---------------- */

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function generateCampaign(brief: Brief, onStage: (stage: number) => void): Promise<Project> {
  const text = activeProvider('text');

  onStage(0);
  await pause(450);

  onStage(1);
  const copy = await text.generateCopy!(brief);

  onStage(2);
  const { meta, scenes: scriptScenes } = await text.generateScript!(brief, copy);

  onStage(3);
  await pause(550);
  const scenes = scriptScenes.map((s) => initSceneRuntime(s, brief));

  // 产品图自动填入产品强相关镜头
  if (brief.productImages.length) {
    let i = 0;
    for (const sc of scenes) {
      if (PRODUCT_BEATS.includes(sc.beat)) {
        sc.image = { status: 'done', url: brief.productImages[i % brief.productImages.length].url, source: 'product' };
        i++;
      }
    }
  }

  onStage(4);
  return {
    id: `proj_${Date.now().toString(36)}`,
    brief: { ...brief },
    copy,
    script: meta,
    scenes,
    status: 'ready',
    generatedAt: new Date().toISOString(),
  };
}

/* ---------------- 单项能力 ---------------- */

export async function generateSceneImage(scene: Scene, brief: Brief): Promise<Scene['image']> {
  const image = activeProvider('image');
  try {
    const res = await image.generateImage!(scene.imagePrompt, { scene, brief });
    return { status: 'done', url: res.url, source: 'ai' };
  } catch {
    return { status: 'failed', url: null, source: null };
  }
}

export async function enhanceProductImage(imageUrl: string, style: Brief['style']): Promise<string> {
  const image = activeProvider('image');
  if (!image.enhanceImage) throw new Error(`图片引擎 ${image.name} 暂不支持修饰`);
  const res = await image.enhanceImage(imageUrl, { style });
  return res.url;
}

/**
 * 启动视频任务并轮询至终态。onUpdate 在每次状态变化时回调。
 */
export async function runSceneVideo(
  scene: Scene,
  opts: { isRetry?: boolean; onUpdate: (video: Scene['video']) => void },
): Promise<void> {
  const provider = activeProvider('video');
  let video: Scene['video'] = { status: 'pending', progress: 0, taskId: null, url: null, error: null };
  opts.onUpdate(video);

  try {
    const { taskId } = await provider.createVideoTask!(scene.videoPrompt, scene.image.url, {
      sceneIndex: scene.index,
      duration: scene.duration,
      isRetry: opts.isRetry,
    });
    video = { ...video, taskId };

    for (;;) {
      await pause(550);
      const st = await provider.getVideoTask!(taskId);
      video = {
        taskId,
        status: st.status as VideoStatus,
        progress: st.progress,
        url: st.url ?? null,
        error: st.error ?? null,
      };
      opts.onUpdate(video);
      if (st.status === 'done' || st.status === 'failed') break;
    }
  } catch (err) {
    opts.onUpdate({ status: 'failed', progress: 0, taskId: null, url: null, error: (err as Error).message });
  }
}
