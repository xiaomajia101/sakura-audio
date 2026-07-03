import { Download, Play } from 'lucide-react';
import type { Project } from '../types';

const STEPS = [
  { key: 'brief', label: 'Brief' },
  { key: 'copy', label: '文案' },
  { key: 'script', label: '脚本' },
  { key: 'board', label: '分镜' },
  { key: 'image', label: '图像' },
  { key: 'video', label: '视频' },
  { key: 'export', label: '导出' },
] as const;

interface Props {
  project: Project | null;
  generating: boolean;
  onExport: () => void;
}

export default function Topbar({ project, generating, onExport }: Props) {
  const ready = project?.status === 'ready';
  const imgDone = !!ready && project!.scenes.every((s) => s.image.status === 'done');
  const vidDone = !!ready && project!.scenes.every((s) => s.video.status === 'done');
  const doneMap: Record<string, boolean> = {
    brief: ready || generating, copy: !!ready, script: !!ready, board: !!ready,
    image: imgDone, video: vidDone, export: false,
  };
  const activeKey = generating ? 'copy' : ready ? (vidDone ? 'export' : imgDone ? 'video' : 'image') : 'brief';

  return (
    <header className="sticky top-0 z-40 flex items-center gap-6 border-b border-linesoft bg-bg/80 px-5 py-3 backdrop-blur-xl">
      {/* 品牌 */}
      <div className="flex min-w-[210px] items-center gap-3 max-lg:min-w-0">
        <div className="grid h-9 w-9 flex-none place-items-center rounded-[10px] bg-gradient-to-br from-accent to-accent2 shadow-[0_4px_14px_rgba(124,92,255,0.45)]">
          <Play size={17} fill="white" stroke="white" />
        </div>
        <div>
          <div className="text-base font-bold tracking-wide">AdCraft Studio</div>
          <div className="-mt-0.5 text-[11.5px] text-mute max-lg:hidden">AI 视频广告创作台 · Desktop</div>
        </div>
      </div>

      {/* 流程 Stepper */}
      <nav className="flex flex-1 items-center justify-center gap-0.5 overflow-x-auto max-xl:hidden" aria-label="创作流程">
        {STEPS.map((s, i) => (
          <span key={s.key} className="flex items-center gap-0.5">
            {i > 0 && <span className="px-0.5 text-[11px] text-[#333d63]">›</span>}
            <span
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[12.5px] transition-colors
                ${s.key === activeKey ? 'border-line bg-card2 text-ink' : 'border-transparent text-mute'}
                ${doneMap[s.key] && s.key !== activeKey ? 'text-ink2' : ''}`}
            >
              <span className={`grid h-[18px] w-[18px] flex-none place-items-center rounded-full text-[10.5px]
                ${s.key === activeKey ? 'bg-gradient-to-r from-accent to-accent2 text-white' : doneMap[s.key] ? 'bg-ok/15 text-ok' : 'bg-card3 text-mute'}`}>
                {doneMap[s.key] && s.key !== activeKey ? '✓' : i + 1}
              </span>
              {s.label}
            </span>
          </span>
        ))}
      </nav>

      {/* 状态 + 导出 */}
      <div className="ml-auto flex items-center gap-3">
        <span className="flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-card2 px-3 py-1.5 text-[12.5px] text-ink2 max-md:hidden">
          <span className={`h-[7px] w-[7px] flex-none rounded-full
            ${generating ? 'animate-pulse bg-accent2' : ready ? 'bg-ok shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-mute'}`} />
          {generating ? '方案生成中…' : ready ? `方案就绪 · ${project!.scenes.length} 个镜头` : '等待 Brief'}
        </span>
        <button className="btn btn-primary px-3.5 py-1.5 text-[12.5px]" onClick={onExport}>
          <Download size={14} /> 导出方案
        </button>
      </div>
    </header>
  );
}
