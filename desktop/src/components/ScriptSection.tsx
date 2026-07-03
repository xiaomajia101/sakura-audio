import type { Project } from '../types';
import Section from './Section';

export default function ScriptSection({ project }: { project: Project }) {
  const s = project.script;
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const th = 'whitespace-nowrap border-b border-linesoft bg-bgsoft px-3.5 py-2.5 text-left text-[11.5px] font-bold tracking-widest text-mute';
  const td = 'border-b border-linesoft px-3.5 py-2.5 align-top text-[13px] leading-relaxed text-ink2 min-w-[120px]';

  const meta = [
    ['总时长', `${s.totalDuration}s`],
    ['镜头', `${project.scenes.length} 个`],
    ['配音', s.voice],
    ['音乐', s.bgm],
  ];

  return (
    <Section id="sec-script" num="02" title="视频脚本" sub={s.title}>
      <div className="mb-4 flex flex-wrap gap-2">
        {meta.map(([k, v]) => (
          <span key={k} className="tag px-3 py-1 text-xs">{k} <b className="ml-1 font-semibold text-ink">{v}</b></span>
        ))}
      </div>
      <div className="mb-4 rounded-r-lg border-l-[3px] border-accent bg-accent/10 px-4 py-3 text-[14.5px] leading-relaxed">
        {s.logline}
      </div>
      <div className="overflow-x-auto rounded-lg border border-linesoft">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr>
              {['镜头', '时长', '画面', '旁白', '字幕', '情绪', '运镜'].map((h) => <th key={h} className={th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {project.scenes.map((sc) => (
              <tr key={sc.id} className="last:[&>td]:border-b-0">
                <td className={`${td} whitespace-nowrap font-bold text-accent2`}>{pad2(sc.index)} {sc.title}</td>
                <td className={`${td} whitespace-nowrap text-mute`}>{sc.duration}s</td>
                <td className={td}>{sc.visual}</td>
                <td className={`${td} min-w-[220px] text-ink`}>{sc.narration}</td>
                <td className={td}>{sc.subtitle}</td>
                <td className={`${td} whitespace-nowrap text-mute`}>{sc.emotion}</td>
                <td className={`${td} whitespace-nowrap text-mute`}>{sc.camera}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
