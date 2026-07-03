import { Image as ImageIcon, Play } from 'lucide-react';
import type { Project, Scene } from '../types';
import Section from './Section';
import SceneCard from './SceneCard';

interface Props {
  project: Project;
  onRegenImage: (scene: Scene) => void;
  onUploadImage: (scene: Scene, file: File) => void;
  onUseProductImage: (scene: Scene) => void;
  onGenVideo: (scene: Scene) => void;
  onGenAllImages: () => void;
  onGenAllVideos: () => void;
}

export default function Storyboard({ project, ...actions }: Props) {
  const count = (st: string) => project.scenes.filter((s) => s.video.status === st).length;
  const imgDone = project.scenes.filter((s) => s.image.status === 'done').length;
  const hasProductImages = project.brief.productImages.length > 0;

  const summary = (
    <div className="flex flex-wrap items-center gap-4 border-b border-linesoft bg-bgsoft px-5 py-3 text-[12.5px] text-mute">
      <SummaryItem label="图片就绪" value={`${imgDone}/${project.scenes.length}`} />
      <SummaryItem label="视频完成" value={count('done')} cls="text-ok" />
      <SummaryItem label="生成中" value={count('generating') + count('pending')} cls="text-accent2" />
      <SummaryItem label="失败" value={count('failed')} cls="text-err" />
      <SummaryItem label="未开始" value={count('idle')} />
    </div>
  );

  return (
    <Section id="sec-board" num="03" title="分镜 & 素材生产" sub="逐镜头图片预览与视频生成任务" band={summary}
      right={
        <>
          <button className="btn btn-xs" onClick={actions.onGenAllImages}><ImageIcon size={12} /> 补全全部图片</button>
          <button className="btn btn-primary btn-xs" onClick={actions.onGenAllVideos}><Play size={12} /> 一键生成全部视频</button>
        </>
      }>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(340px,1fr))] gap-4 max-md:grid-cols-1">
        {project.scenes.map((sc) => (
          <SceneCard key={sc.id} scene={sc} hasProductImages={hasProductImages}
            onRegenImage={() => actions.onRegenImage(sc)}
            onUploadImage={(f) => actions.onUploadImage(sc, f)}
            onUseProductImage={() => actions.onUseProductImage(sc)}
            onGenVideo={() => actions.onGenVideo(sc)} />
        ))}
      </div>
    </Section>
  );
}

function SummaryItem({ label, value, cls = '' }: { label: string; value: number | string; cls?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {label} <span className={`text-sm font-extrabold ${cls}`}>{value}</span>
    </span>
  );
}
