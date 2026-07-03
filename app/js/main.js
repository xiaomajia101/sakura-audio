/**
 * 应用入口：状态管理 + 事件绑定
 */

import { generateCampaign, generateSceneImage, startSceneVideo, enhanceProductImage } from './pipeline.js';
import { buildDemoProject, buildDemoProductImages, DEMO_BRIEF, DEMO_LIVE_SCENE_INDEX } from './demo.js';
import {
  renderStepper, renderStatusPill, renderProviders, renderBriefOptions, renderProductImages,
  renderWorkspace, updateGenProgress, updateSceneCard, togglePromptOpen, toast, GEN_STAGES,
} from './ui.js';

/* ---------------- 全局状态 ---------------- */

const state = {
  project: null,
  generating: false,
  briefSelection: { style: 'brand', duration: 30, language: 'zh' },
  productImages: [], // [{id, name, url, enhancedUrl, status: raw|enhancing|enhanced|failed}]
};

function refreshChrome() {
  renderStepper(state.project, state.generating);
  renderStatusPill(state.project, state.generating);
}

function fullRender(opts = {}) {
  renderWorkspace(state.project, { generating: state.generating, ...opts });
  refreshChrome();
}

function sceneById(id) {
  return state.project?.scenes.find((s) => s.id === id);
}

/* ---------------- Brief 表单 ---------------- */

function readBrief() {
  return {
    productName: document.getElementById('productName').value.trim(),
    rawText: document.getElementById('rawText').value.trim(),
    audience: document.getElementById('audience').value.trim(),
    ...state.briefSelection,
    // 优先使用修饰后的产品图；仍在修饰中的用原图兜底
    productImages: state.productImages.map((p) => ({ url: p.enhancedUrl || p.url })),
  };
}

function fillBriefForm(brief) {
  document.getElementById('productName').value = brief.productName || '';
  document.getElementById('rawText').value = brief.rawText || '';
  document.getElementById('audience').value = brief.audience || '';
  state.briefSelection = { style: brief.style, duration: brief.duration, language: brief.language };
  renderBriefOptions(state.briefSelection);
}

/* ---------------- 生成流程 ---------------- */

async function handleGenerate() {
  if (state.generating) return;
  const brief = readBrief();
  if (!brief.rawText) {
    toast('请先填写原始文案');
    document.getElementById('rawText').focus();
    return;
  }

  state.generating = true;
  document.getElementById('btnGenerate').disabled = true;
  fullRender({ stageIndex: 0 });
  window.scrollTo({ top: 0, behavior: 'smooth' });

  try {
    const project = await generateCampaign(brief, (stage) => {
      updateGenProgress(Math.min(stage, GEN_STAGES.length - 1));
    });
    // 收尾停顿，让最后一步的完成态可见
    await new Promise((r) => setTimeout(r, 400));
    state.project = project;
    state.generating = false;
    fullRender();
    toast('广告方案已生成 ✓');
    // 自动补齐尚无图片的分镜（产品图已占用的镜头保持不动）
    const empty = project.scenes.filter((sc) => sc.image.status !== 'done');
    await Promise.all(empty.map((sc) => regenImage(sc.id, { silent: true })));
  } catch (err) {
    state.generating = false;
    fullRender();
    toast(`生成失败：${err.message}`);
  } finally {
    document.getElementById('btnGenerate').disabled = false;
  }
}

function loadDemo() {
  state.productImages = buildDemoProductImages();
  state.project = buildDemoProject(state.productImages);
  state.generating = false;
  fillBriefForm(DEMO_BRIEF);
  renderProductImages(state.productImages);
  fullRender();
  // 让其中一个镜头真实跑一遍 mock 视频任务，演示实时进度
  const live = state.project.scenes[DEMO_LIVE_SCENE_INDEX];
  if (live && live.video.status === 'idle') genVideo(live.id, { silent: true });
}

/* ---------------- 图片 ---------------- */

async function regenImage(sceneId, { silent = false } = {}) {
  const scene = sceneById(sceneId);
  if (!scene || scene.image.status === 'generating') return;
  scene.image = { ...scene.image, status: 'generating' };
  updateSceneCard(state.project, scene);
  await generateSceneImage(state.project, scene);
  updateSceneCard(state.project, scene);
  refreshChrome();
  if (!silent) toast(scene.image.status === 'done' ? `Scene ${scene.index} 图片已生成` : '图片生成失败');
}

let uploadTargetId = null;

function handleUploadChange(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  const scene = sceneById(uploadTargetId);
  if (!file || !scene) return;
  const reader = new FileReader();
  reader.onload = () => {
    scene.image = { status: 'done', url: reader.result, source: 'upload' };
    updateSceneCard(state.project, scene);
    refreshChrome();
    toast(`Scene ${scene.index} 已替换为上传图片`);
  };
  reader.readAsDataURL(file);
}

/* ---------------- 产品图：上传 → AI 修饰 ---------------- */

let pimgSeq = 0;

/** 产品图变化后同步到已生成的方案，让分镜卡片立即可用「用产品图」 */
function syncProjectProductImages() {
  if (!state.project || state.project.status !== 'ready') return;
  state.project.brief.productImages = state.productImages.map((p) => ({ url: p.enhancedUrl || p.url }));
  fullRender();
}

async function addProductImages(files) {
  const brief = readBrief();
  for (const file of files) {
    const url = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('读取文件失败'));
      r.readAsDataURL(file);
    }).catch(() => null);
    if (!url) { toast(`「${file.name}」读取失败`); continue; }

    const item = { id: `pimg-${++pimgSeq}`, name: file.name, url, enhancedUrl: null, status: 'enhancing' };
    state.productImages.push(item);
    renderProductImages(state.productImages);

    // 后台 AI 修饰（mock：按所选风格做 Canvas 调色）
    enhanceProductImage(url, brief)
      .then((enhancedUrl) => {
        item.enhancedUrl = enhancedUrl;
        item.status = 'enhanced';
        toast(`「${file.name}」修饰完成 ✓`);
      })
      .catch(() => {
        item.status = 'raw'; // 修饰失败保留原图，不阻塞流程
        toast(`「${file.name}」修饰失败，已保留原图`);
      })
      .finally(() => {
        renderProductImages(state.productImages);
        syncProjectProductImages();
      });
  }
}

function removeProductImage(id) {
  state.productImages = state.productImages.filter((p) => p.id !== id);
  renderProductImages(state.productImages);
  syncProjectProductImages();
}

/** 分镜卡片上点「用产品图」：在产品图之间轮换 */
function useProductImage(sceneId) {
  const scene = sceneById(sceneId);
  const imgs = state.project?.brief?.productImages || [];
  if (!scene || !imgs.length) { toast('请先在左侧上传产品图'); return; }
  scene._pimgCursor = ((scene._pimgCursor ?? -1) + 1) % imgs.length;
  scene.image = { status: 'done', url: imgs[scene._pimgCursor].url, source: 'product' };
  updateSceneCard(state.project, scene);
  refreshChrome();
  toast(`Scene ${scene.index} 已使用产品图 ${scene._pimgCursor + 1}/${imgs.length}`);
}

/* ---------------- 视频 ---------------- */

async function genVideo(sceneId, { silent = false } = {}) {
  const scene = sceneById(sceneId);
  if (!scene) return;
  if (scene.video.status === 'pending' || scene.video.status === 'generating') return;
  const isRetry = scene.video.status === 'failed';
  await startSceneVideo(state.project, scene, {
    isRetry,
    onUpdate: (sc) => { updateSceneCard(state.project, sc); refreshChrome(); },
  });
  if (!silent) {
    toast(scene.video.status === 'done' ? `Scene ${scene.index} 视频生成完成 ✓` : `Scene ${scene.index} 视频生成失败，可重试`);
  }
}

function genAllVideos() {
  const targets = state.project.scenes.filter((s) => ['idle', 'failed'].includes(s.video.status));
  if (!targets.length) { toast('所有镜头的视频任务都已提交或完成'); return; }
  toast(`已提交 ${targets.length} 个视频生成任务`);
  targets.forEach((s) => genVideo(s.id, { silent: true }));
}

function genAllImages() {
  const targets = state.project.scenes.filter((s) => s.image.status !== 'done' && s.image.status !== 'generating');
  if (!targets.length) { toast('全部分镜图片已就绪'); return; }
  targets.forEach((s) => regenImage(s.id, { silent: true }));
}

/* ---------------- 导出 ---------------- */

async function doExport(action, key) {
  if (!state.project || state.project.status !== 'ready') {
    toast('请先生成广告方案');
    return;
  }
  const { downloadExportFile, downloadProjectZip } = await import('./exporters.js');
  if (action === 'export-zip') {
    downloadProjectZip(state.project);
    toast('方案包已开始下载 📦');
  } else {
    downloadExportFile(state.project, key);
    toast('文件已开始下载');
  }
}

/* ---------------- 事件绑定 ---------------- */

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action], [data-field]');
  if (!btn) return;

  // Brief 表单里的 chips / 分段选择
  if (btn.dataset.field) {
    const { field, value } = btn.dataset;
    state.briefSelection[field] = field === 'duration' ? Number(value) : value;
    renderBriefOptions(state.briefSelection);
    return;
  }

  const { action } = btn.dataset;
  switch (action) {
    case 'load-demo': loadDemo(); toast('已载入演示案例'); break;
    case 'focus-brief':
      document.getElementById('rawText').focus();
      document.getElementById('rawText').scrollIntoView({ behavior: 'smooth', block: 'center' });
      break;
    case 'goto': {
      const anchor = btn.dataset.anchor;
      if (anchor) document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    case 'goto-export': {
      const sec = document.getElementById('sec-export');
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else toast('请先生成广告方案');
      break;
    }
    case 'copy-text':
      navigator.clipboard?.writeText(btn.dataset.copy || '')
        .then(() => toast('已复制到剪贴板 ✓'))
        .catch(() => toast('复制失败，请手动选择复制'));
      break;
    case 'toggle-prompt': {
      togglePromptOpen(btn.dataset.scene, btn.dataset.kind);
      const scene = sceneById(btn.dataset.scene);
      if (scene) updateSceneCard(state.project, scene);
      break;
    }
    case 'regen-image': regenImage(btn.dataset.scene); break;
    case 'upload-image':
      uploadTargetId = btn.dataset.scene;
      document.getElementById('imageUploadInput').click();
      break;
    case 'use-product-image': useProductImage(btn.dataset.scene); break;
    case 'pimg-add': document.getElementById('productImagesInput').click(); break;
    case 'pimg-remove': removeProductImage(btn.dataset.id); break;
    case 'gen-video': genVideo(btn.dataset.scene); break;
    case 'gen-all-videos': genAllVideos(); break;
    case 'gen-all-images': genAllImages(); break;
    case 'export-zip': doExport('export-zip'); break;
    case 'export-file': doExport('export-file', btn.dataset.key); break;
  }
});

document.getElementById('briefForm').addEventListener('submit', (e) => {
  e.preventDefault();
  handleGenerate();
});

document.getElementById('imageUploadInput').addEventListener('change', handleUploadChange);

document.getElementById('productImagesInput').addEventListener('change', (e) => {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (files.length) addProductImages(files);
});

/* ---------------- 启动 ---------------- */

renderProviders();
renderBriefOptions(state.briefSelection);
renderProductImages(state.productImages);
loadDemo(); // 打开页面即展示完整演示案例
