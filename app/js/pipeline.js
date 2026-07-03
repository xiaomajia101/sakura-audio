/**
 * 生成编排 Pipeline
 * ============================
 * Brief → 文案润色 → 视频脚本 → 分镜 → 图片/视频提示词
 * 所有 AI 能力经由 provider adapter 调用（见 providers/）。
 */

import { activeProvider, STYLE_DEFS } from './providers/index.js';

/* ---------------- 提示词构建（provider 无关，真实 API 可直接复用） ---------------- */

export function buildImagePrompt(scene, brief) {
  const S = STYLE_DEFS[brief.style] || STYLE_DEFS.brand;
  const subject = brief.productName ? `featuring the product "${brief.productName}"` : 'product-centric composition';
  return [
    scene.visual,
    subject,
    S.imageStyle,
    '16:9 cinematic composition, commercial advertising still, ultra detailed, professional color grading, 8k',
    '--no watermark, text, logo distortion',
  ].join(', ');
}

export function buildVideoPrompt(scene, brief) {
  const S = STYLE_DEFS[brief.style] || STYLE_DEFS.brand;
  return [
    `Animate this storyboard frame: ${scene.visual}`,
    `camera: ${scene.cameraEn}`,
    S.motionStyle,
    `duration ${scene.duration}s, 16:9, 24fps`,
    'seamless natural motion, no morphing artifacts, commercial grade quality',
  ].join(', ');
}

/* ---------------- 场景运行时状态 ---------------- */

export function initSceneRuntime(scene, brief) {
  return {
    ...scene,
    id: `scene-${scene.index}`,
    imagePrompt: buildImagePrompt(scene, brief),
    videoPrompt: buildVideoPrompt(scene, brief),
    image: { status: 'empty', url: null, source: null },       // empty | generating | done | failed
    video: { status: 'idle', progress: 0, taskId: null, url: null, error: null }, // idle | pending | generating | done | failed
  };
}

/* ---------------- 主流程 ---------------- */

/**
 * 生成完整广告方案。
 * @param {object} brief  {rawText, productName, audience, style, duration, language}
 * @param {function} onStage  阶段回调 (stageIndex) —— 用于 UI 进度展示
 * @returns project 对象
 */
export async function generateCampaign(brief, onStage = () => {}) {
  const text = activeProvider('text');

  onStage(0); // 解析 Brief（本地，无耗时，仅作节奏）
  await new Promise((r) => setTimeout(r, 450));

  onStage(1); // 文案润色
  const copy = await text.generateCopy(brief);

  onStage(2); // 脚本生成
  const script = await text.generateScript(brief, copy);

  onStage(3); // 分镜 & 提示词
  await new Promise((r) => setTimeout(r, 550));
  const scenes = script.scenes.map((s) => initSceneRuntime(s, brief));

  onStage(4);
  return {
    brief: { ...brief },
    copy,
    script: { ...script, scenes: undefined },
    scenes,
    status: 'ready',
    generatedAt: new Date().toISOString(),
  };
}

/* ---------------- 图片生成 ---------------- */

export async function generateSceneImage(project, scene) {
  const image = activeProvider('image');
  scene.image = { status: 'generating', url: scene.image.url, source: scene.image.source };
  try {
    const res = await image.generateImage(scene.imagePrompt, {
      scene,
      brief: project.brief,
      aspectRatio: '16:9',
      sceneIndex: scene.index,
    });
    scene.image = { status: 'done', url: res.url, source: 'ai' };
  } catch (err) {
    scene.image = { status: 'failed', url: null, source: null, error: err.message };
  }
  return scene.image;
}

/* ---------------- 视频生成（异步任务轮询） ---------------- */

export async function startSceneVideo(project, scene, { isRetry = false, onUpdate = () => {} } = {}) {
  const video = activeProvider('video');
  scene.video = { status: 'pending', progress: 0, taskId: null, url: null, error: null };
  onUpdate(scene);

  try {
    const { taskId } = await video.createVideoTask(scene.videoPrompt, scene.image.url, {
      sceneIndex: scene.index,
      duration: scene.duration,
      isRetry,
    });
    scene.video.taskId = taskId;

    // 轮询任务状态直至终态
    while (true) {
      await new Promise((r) => setTimeout(r, 550));
      const st = await video.getVideoTask(taskId);
      scene.video.status = st.status;
      scene.video.progress = st.progress;
      scene.video.url = st.url || null;
      scene.video.error = st.error || null;
      onUpdate(scene);
      if (st.status === 'done' || st.status === 'failed') break;
    }
  } catch (err) {
    scene.video = { status: 'failed', progress: 0, taskId: null, url: null, error: err.message };
    onUpdate(scene);
  }
  return scene.video;
}
