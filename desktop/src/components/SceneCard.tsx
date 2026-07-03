import { Camera, ChevronDown, Copy, Image as ImageIcon, Play, RefreshCw, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Scene, VideoStatus } from '../types';
import { toast } from '../lib/toast';

interface Props {
  scene: Scene;
  hasProductImages: boolean;
  onRegenImage: () => void;
  onUploadImage: (file: File) => void;
  onUseProductImage: () => void;
  onGenVideo: () => void;
}

const VIDEO_BADGE: Record<VideoStatus, { cls: string; label: string }> = {
  idle: { cls: 'border-line bg-card3 text-mute', label: '视频未生成' },
  pending: { cls: 'border-warn/30 bg-warn/10 text-warn', label: '排队中' },
  generating: { cls: 'border-accent2/30 bg-accent2/10 text-accent2', label: '视频生成中' },
  done: { cls: 'border-ok/30 bg-ok/10 text-ok', label: '视频已生成' },
  failed: { cls: 'border-err/30 bg-err/10 text-err', label: '生成失败' },
};

const SRC_LABEL: Record<string, string> = { upload: '已上传', product: '产品图', ai: 'AI 生成' };

export default function SceneCard({ scene, hasProductImages, ...actions }: Props) {
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const fileRef = useRef<HTMLInputElement>(null);
  const img = scene.image;
  const v = scene.video;
  const busy = v.status === 'pending' || v.status === 'generating';
  const badge = VIDEO_BADGE[v.status];

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-linesoft bg-bgsoft transition-all hover:-translate-y-0.5 hover:border-line hover:shadow-[0_10px_34px_rgba(3,6,18,0.45)]">
      {/* 头部标签 */}
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <span className="rounded-[7px] bg-gradient-to-r from-accent to-accent2 px-2.5 py-0.5 text-[11px] font-extrabold tracking-widest text-white">
          SCENE {pad2(scene.index)}
        </span>
        <span className="tag font-bold text-accent2">{scene.duration}s</span>
        <span className="tag">{scene.title}</span>
        <span className="tag">情绪·{scene.emotion}</span>
        <span className="tag">{scene.camera}</span>
      </div>

      {/* 图片预览 */}
      <div className="relative aspect-video overflow-hidden bg-card">
        {img.status === 'done' && img.url ? (
          <>
            <img src={img.url} alt={`Scene ${scene.index} 预览图`} loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute left-2 top-2 rounded-full border border-white/15 bg-bg/70 px-2.5 py-0.5 text-[10.5px] font-bold tracking-wider text-ink2 backdrop-blur">
              {SRC_LABEL[img.source ?? 'ai']}
            </span>
            {v.status === 'done' && (
              <div className="absolute inset-0 grid place-items-center bg-black/25">
                <span className="grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-bg/75 text-white backdrop-blur">
                  <Play size={16} fill="currentColor" />
                </span>
              </div>
            )}
          </>
        ) : img.status === 'generating' ? (
          <div className="flex h-full flex-col items-center justify-center gap-2.5 text-xs text-mute">
            <span className="h-[26px] w-[26px] animate-spin rounded-full border-[3px] border-card3 border-t-accent2" />
            图片生成中…
          </div>
        ) : img.status === 'failed' ? (
          <div className="flex h-full items-center justify-center bg-err/5 text-xs text-err">✕ 图片生成失败，可重试</div>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-mute">暂无预览图 · 点击生成或上传</div>
        )}

        {/* 悬浮操作（触屏常显） */}
        <div className="absolute bottom-2 right-2 flex gap-1.5 opacity-0 transition-all group-hover:opacity-100 [@media(hover:none)]:opacity-100">
          <MediaBtn onClick={actions.onRegenImage} disabled={img.status === 'generating'}>
            <RefreshCw size={11} /> {img.status === 'done' ? '重新生成' : '生成图片'}
          </MediaBtn>
          {hasProductImages && (
            <MediaBtn onClick={actions.onUseProductImage}><Camera size={11} /> 用产品图</MediaBtn>
          )}
          <MediaBtn onClick={() => fileRef.current?.click()}><Upload size={11} /> 上传替换</MediaBtn>
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) actions.onUploadImage(f);
          }} />
      </div>

      {/* 正文 */}
      <div className="flex flex-col gap-2.5 px-4 pb-1 pt-3.5">
        <Row label="画面">{scene.visual}</Row>
        <Row label="旁白" strong>{scene.narration}</Row>
        <div className="rounded-lg border border-dashed border-accent2/30 bg-accent2/5 px-3 py-1.5 text-center text-[12.5px] text-accent2">
          字幕：{scene.subtitle}
        </div>
        <PromptBlock icon={<ImageIcon size={12} />} title="图片提示词 IMAGE PROMPT" text={scene.imagePrompt} />
        <PromptBlock icon={<Play size={12} />} title="视频提示词 VIDEO PROMPT" text={scene.videoPrompt} />
      </div>

      {/* 底部：视频任务 */}
      <div className="mt-auto flex items-center gap-2.5 border-t border-linesoft px-4 py-3">
        <span title={v.error ?? ''}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[11.5px] font-bold ${badge.cls}`}>
          <span className={`h-1.5 w-1.5 rounded-full bg-current ${v.status === 'generating' ? 'animate-pulse' : ''}`} />
          {v.status === 'generating' ? `${badge.label} ${v.progress}%` : badge.label}
        </span>
        {busy && (
          <div className="h-[5px] min-w-10 flex-1 overflow-hidden rounded-full bg-card3">
            <i className="block h-full rounded-full bg-gradient-to-r from-accent to-accent2 transition-[width] duration-300" style={{ width: `${v.progress}%` }} />
          </div>
        )}
        <button className="btn btn-xs ml-auto" disabled={busy} onClick={actions.onGenVideo}>
          {busy ? '生成中…' : v.status === 'failed' ? '↻ 重试' : v.status === 'done' ? '重新生成' : '▶ 生成视频'}
        </button>
      </div>
    </article>
  );
}

function MediaBtn({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button disabled={disabled} onClick={onClick}
      className="flex items-center gap-1 rounded-lg border border-white/15 bg-bg/75 px-2.5 py-1 text-[11.5px] font-semibold text-white backdrop-blur transition-colors hover:bg-accent/80 disabled:opacity-50">
      {children}
    </button>
  );
}

function Row({ label, strong, children }: { label: string; strong?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 text-[13px] leading-relaxed">
      <span className="w-[34px] flex-none pt-0.5 text-[11px] font-bold tracking-wide text-mute">{label}</span>
      <span className={`min-w-0 ${strong ? 'text-ink' : 'text-ink2'}`}>{children}</span>
    </div>
  );
}

function PromptBlock({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="-mx-4 border-t border-linesoft">
      <button
        className="flex w-full items-center gap-2 px-4 py-2.5 text-[11.5px] font-bold tracking-wider text-mute transition-colors hover:text-ink2"
        onClick={() => setOpen(!open)}>
        {icon} {title}
        <ChevronDown size={12} className={`ml-auto transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-3">
          <div className="mb-2 whitespace-pre-wrap break-words rounded-lg border border-linesoft bg-card px-3 py-2.5 font-mono text-[11.8px] leading-[1.7] text-[#a9b5dd]">
            {text}
          </div>
          <button className="btn btn-xs"
            onClick={() => navigator.clipboard.writeText(text).then(() => toast('已复制提示词 ✓')).catch(() => toast('复制失败'))}>
            <Copy size={11} /> 复制提示词
          </button>
        </div>
      )}
    </div>
  );
}
