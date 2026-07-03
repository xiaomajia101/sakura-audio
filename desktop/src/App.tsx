import { useCallback, useEffect, useRef, useState } from 'react';
import type { Brief, ProductImage, Project, Scene } from './types';
import { enhanceProductImage, generateCampaign, generateSceneImage, runSceneVideo } from './lib/pipeline';
import { buildDemoProductImages, buildDemoProject, DEMO_BRIEF, DEMO_LIVE_SCENE_INDEX } from './lib/demo';
import { EXPORT_FILES, packProjectFiles } from './lib/exporters';
import { exportProjectPackage, loadLastProject, saveProject, saveSingleFile } from './lib/tauri';
import { toast } from './lib/toast';
import Topbar from './components/Topbar';
import BriefPanel, { type BriefForm } from './components/BriefPanel';
import ProviderPanel from './components/ProviderPanel';
import Hero from './components/Hero';
import GenProgress from './components/GenProgress';
import CopySection from './components/CopySection';
import ScriptSection from './components/ScriptSection';
import Storyboard from './components/Storyboard';
import ExportSection from './components/ExportSection';
import Toast from './components/Toast';

let pimgSeq = 0;

export default function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [generating, setGenerating] = useState(false);
  const [stage, setStage] = useState(0);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [form, setForm] = useState<BriefForm>({
    productName: '', rawText: '', audience: '', style: 'brand', duration: 30, language: 'zh',
  });
  const pimgCursor = useRef(new Map<string, number>());
  const booted = useRef(false);

  /* ---------------- 场景局部更新 ---------------- */

  const updateScene = useCallback((sceneId: string, patch: Partial<Scene>) => {
    setProject((prev) => prev
      ? { ...prev, scenes: prev.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s)) }
      : prev);
  }, []);

  /* ---------------- 启动：恢复上次项目或载入演示 ---------------- */

  const loadDemo = useCallback((silent = false) => {
    const pimgs = buildDemoProductImages();
    const proj = buildDemoProject(pimgs);
    setProductImages(pimgs);
    setProject(proj);
    setForm({ ...DEMO_BRIEF });
    if (!silent) toast('已载入演示案例');
    // 让一个镜头真实跑一遍 mock 视频任务，展示实时进度
    const live = proj.scenes[DEMO_LIVE_SCENE_INDEX];
    if (live && live.video.status === 'idle') startVideo(live, { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    (async () => {
      const saved = await loadLastProject();
      if (saved) {
        setProject(saved);
        setForm({
          productName: saved.brief.productName, rawText: saved.brief.rawText, audience: saved.brief.audience,
          style: saved.brief.style, duration: saved.brief.duration, language: saved.brief.language,
        });
        setProductImages(saved.brief.productImages.map((p, i) => ({
          id: `restored-${i}`, name: `product-${i + 1}`, url: p.url, enhancedUrl: p.url, status: 'enhanced',
        })));
        toast('已恢复上次的项目');
      } else {
        loadDemo(true);
      }
    })();
  }, [loadDemo]);

  /* ---------------- 自动保存（防抖） ---------------- */

  useEffect(() => {
    if (!project) return;
    const t = setTimeout(() => { saveProject(project).catch(() => {}); }, 800);
    return () => clearTimeout(t);
  }, [project]);

  /* ---------------- 生成 ---------------- */

  const readBrief = (): Brief => ({
    ...form,
    productImages: productImages.map((p) => ({ url: p.enhancedUrl || p.url })),
  });

  async function handleGenerate() {
    if (generating) return;
    const brief = readBrief();
    if (!brief.rawText.trim()) {
      toast('请先填写原始文案');
      document.getElementById('rawText')?.focus();
      return;
    }
    setGenerating(true);
    setStage(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const proj = await generateCampaign(brief, setStage);
      await new Promise((r) => setTimeout(r, 400));
      setProject(proj);
      setGenerating(false);
      toast('广告方案已生成 ✓');
      // 自动补齐尚无图片的分镜（产品图占用的镜头保持不动）
      proj.scenes.filter((sc) => sc.image.status !== 'done').forEach((sc) => regenImage(sc, true));
    } catch (err) {
      setGenerating(false);
      toast(`生成失败：${(err as Error).message}`);
    }
  }

  /* ---------------- 图片 ---------------- */

  async function regenImage(scene: Scene, silent = false) {
    updateScene(scene.id, { image: { ...scene.image, status: 'generating' } });
    const brief = project?.brief ?? readBrief();
    const image = await generateSceneImage(scene, brief);
    updateScene(scene.id, { image });
    if (!silent) toast(image.status === 'done' ? `Scene ${scene.index} 图片已生成` : '图片生成失败');
  }

  function uploadSceneImage(scene: Scene, file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      updateScene(scene.id, { image: { status: 'done', url: reader.result as string, source: 'upload' } });
      toast(`Scene ${scene.index} 已替换为上传图片`);
    };
    reader.readAsDataURL(file);
  }

  function useProductImage(scene: Scene) {
    const imgs = project?.brief.productImages ?? [];
    if (!imgs.length) { toast('请先在左侧上传产品图'); return; }
    const next = ((pimgCursor.current.get(scene.id) ?? -1) + 1) % imgs.length;
    pimgCursor.current.set(scene.id, next);
    updateScene(scene.id, { image: { status: 'done', url: imgs[next].url, source: 'product' } });
    toast(`Scene ${scene.index} 已使用产品图 ${next + 1}/${imgs.length}`);
  }

  /* ---------------- 产品图上传 & 修饰 ---------------- */

  async function addProductImages(files: File[]) {
    for (const file of files) {
      const url = await new Promise<string | null>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result as string);
        r.onerror = () => resolve(null);
        r.readAsDataURL(file);
      });
      if (!url) { toast(`「${file.name}」读取失败`); continue; }

      const item: ProductImage = { id: `pimg-${++pimgSeq}`, name: file.name, url, enhancedUrl: null, status: 'enhancing' };
      setProductImages((prev) => [...prev, item]);

      enhanceProductImage(url, form.style)
        .then((enhancedUrl) => {
          setProductImages((prev) => prev.map((p) => (p.id === item.id ? { ...p, enhancedUrl, status: 'enhanced' } : p)));
          toast(`「${file.name}」修饰完成 ✓`);
        })
        .catch(() => {
          setProductImages((prev) => prev.map((p) => (p.id === item.id ? { ...p, status: 'raw' } : p)));
          toast(`「${file.name}」修饰失败，已保留原图`);
        });
    }
  }

  function removeProductImage(id: string) {
    setProductImages((prev) => prev.filter((p) => p.id !== id));
  }

  // 产品图变化后同步进已生成的方案，让分镜卡「用产品图」立即可用
  useEffect(() => {
    if (!project) return;
    const urls = productImages.filter((p) => p.status !== 'enhancing').map((p) => ({ url: p.enhancedUrl || p.url }));
    if (JSON.stringify(urls) !== JSON.stringify(project.brief.productImages)) {
      setProject((prev) => (prev ? { ...prev, brief: { ...prev.brief, productImages: urls } } : prev));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productImages]);

  /* ---------------- 视频 ---------------- */

  async function startVideo(scene: Scene, opts: { silent?: boolean } = {}) {
    if (scene.video.status === 'pending' || scene.video.status === 'generating') return;
    const isRetry = scene.video.status === 'failed';
    let last = scene.video;
    await runSceneVideo(scene, {
      isRetry,
      onUpdate: (video) => { last = video; updateScene(scene.id, { video }); },
    });
    if (!opts.silent) {
      toast(last.status === 'done' ? `Scene ${scene.index} 视频生成完成 ✓` : `Scene ${scene.index} 视频生成失败，可重试`);
    }
  }

  function genAllVideos() {
    if (!project) return;
    const targets = project.scenes.filter((s) => s.video.status === 'idle' || s.video.status === 'failed');
    if (!targets.length) { toast('所有镜头的视频任务都已提交或完成'); return; }
    toast(`已提交 ${targets.length} 个视频生成任务`);
    targets.forEach((s) => startVideo(s, { silent: true }));
  }

  function genAllImages() {
    if (!project) return;
    const targets = project.scenes.filter((s) => s.image.status !== 'done' && s.image.status !== 'generating');
    if (!targets.length) { toast('全部分镜图片已就绪'); return; }
    targets.forEach((s) => regenImage(s, true));
  }

  /* ---------------- 导出 ---------------- */

  async function exportPackage() {
    if (!project) { toast('请先生成广告方案'); return; }
    try {
      const dir = await exportProjectPackage(project, packProjectFiles(project));
      toast(dir ? `方案包已导出：${dir}` : '方案包已开始下载 📦');
    } catch (err) {
      toast(`导出失败：${(err as Error).message}`);
    }
  }

  async function exportSingle(key: string) {
    if (!project) { toast('请先生成广告方案'); return; }
    const entry = EXPORT_FILES.find((f) => f.key === key);
    if (!entry) return;
    try {
      const saved = await saveSingleFile(entry.name, entry.build(project));
      if (saved !== false) toast(`${entry.name} 已导出`);
    } catch (err) {
      toast(`导出失败：${(err as Error).message}`);
    }
  }

  /* ---------------- 渲染 ---------------- */

  return (
    <div className="min-h-full">
      <Topbar project={project} generating={generating}
        onExport={() => {
          const sec = document.getElementById('sec-export');
          if (sec) sec.scrollIntoView({ behavior: 'smooth' });
          else toast('请先生成广告方案');
        }} />

      <div className="mx-auto grid max-w-[1660px] grid-cols-[372px_minmax(0,1fr)] items-start gap-5 p-5 max-xl:grid-cols-[320px_minmax(0,1fr)] max-lg:grid-cols-1 max-lg:p-3.5">
        {/* 左侧 Brief */}
        <aside className="sticky top-[76px] flex max-h-[calc(100vh-96px)] flex-col gap-4 overflow-y-auto pr-0.5 max-lg:static max-lg:max-h-none max-lg:overflow-visible">
          <BriefPanel form={form} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
            productImages={productImages}
            onAddProductImages={addProductImages}
            onRemoveProductImage={removeProductImage}
            generating={generating}
            onGenerate={handleGenerate}
            onLoadDemo={() => loadDemo()} />
          <ProviderPanel />
        </aside>

        {/* 右侧工作区 */}
        <main className="flex min-w-0 flex-col gap-5">
          {generating ? (
            <GenProgress stage={stage} />
          ) : project ? (
            <>
              <CopySection project={project} />
              <ScriptSection project={project} />
              <Storyboard project={project}
                onRegenImage={(sc) => regenImage(sc)}
                onUploadImage={uploadSceneImage}
                onUseProductImage={useProductImage}
                onGenVideo={(sc) => startVideo(sc)}
                onGenAllImages={genAllImages}
                onGenAllVideos={genAllVideos} />
              <ExportSection project={project} onExportPackage={exportPackage} onExportSingle={exportSingle} />
            </>
          ) : (
            <Hero onLoadDemo={() => loadDemo()} onFocusBrief={() => document.getElementById('rawText')?.focus()} />
          )}
        </main>
      </div>

      <Toast />
    </div>
  );
}
