import { Copy } from 'lucide-react';
import type { Project } from '../types';
import { toast } from '../lib/toast';
import Section from './Section';

export default function CopySection({ project }: { project: Project }) {
  const c = project.copy;

  const copyAll = () => {
    navigator.clipboard.writeText(`${c.headline}\n\n${c.body}`)
      .then(() => toast('已复制到剪贴板 ✓'))
      .catch(() => toast('复制失败，请手动选择复制'));
  };

  const colTitle = 'mb-2.5 flex items-center gap-2 text-xs font-bold tracking-widest';
  const col = 'rounded-lg border border-linesoft bg-bgsoft p-4';

  return (
    <Section id="sec-copy" num="01" title="文案策略" sub={`润色后的广告文案 · ${c.tone}`}
      right={<button className="btn btn-xs" onClick={copyAll}><Copy size={12} /> 复制文案</button>}>
      <div className="mb-3 bg-gradient-to-r from-white to-[#c4b5fd] bg-clip-text text-[21px] font-bold leading-snug text-transparent">
        {c.headline}
      </div>
      <div className="whitespace-pre-wrap rounded-lg border border-linesoft bg-bgsoft px-4.5 py-4 text-[14.5px] leading-[1.9] text-ink2">
        {c.body}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3.5 max-lg:grid-cols-1">
        <div className={col}>
          <h4 className={`${colTitle} text-ok`}>核心卖点</h4>
          <ul className="flex flex-col gap-1.5">
            {c.sellingPoints.map((s) => <li key={s} className="flex gap-2 text-[13px] leading-relaxed text-ink2"><span className="font-extrabold text-mute">·</span>{s}</li>)}
          </ul>
        </div>
        <div className={col}>
          <h4 className={`${colTitle} text-warn`}>用户痛点</h4>
          <ul className="flex flex-col gap-1.5">
            {c.painPoints.map((s) => <li key={s} className="flex gap-2 text-[13px] leading-relaxed text-ink2"><span className="font-extrabold text-mute">·</span>{s}</li>)}
          </ul>
        </div>
        <div className={col}>
          <h4 className={`${colTitle} text-accent2`}>行动号召 CTA</h4>
          <div className="text-sm font-semibold leading-relaxed">{c.cta}</div>
          <div className="mt-2 text-xs text-mute">建议出现在片尾 3 秒 + 封面文案</div>
        </div>
      </div>
    </Section>
  );
}
