export const GEN_STAGES = [
  '解析 Brief，识别产品与人群',
  '润色广告文案，提炼卖点 / 痛点 / CTA',
  '编写视频脚本，规划叙事节奏',
  '拆分分镜，生成图片与视频提示词',
  '完成，整理方案',
];

/** 生成过程分阶段进度 */
export default function GenProgress({ stage }: { stage: number }) {
  return (
    <section className="animate-rise rounded-2xl border border-linesoft bg-gradient-to-b from-card2 to-card p-6 shadow-[0_4px_16px_rgba(3,6,18,0.3)]">
      <div className="mb-5 flex items-center gap-3">
        <span className="h-[34px] w-[34px] flex-none animate-spin rounded-full border-[3px] border-card3 border-t-accent2" />
        <div>
          <div className="text-base font-bold">AI 正在生成广告方案</div>
          <div className="text-xs text-mute">通常需要几秒钟，请稍候…</div>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        {GEN_STAGES.map((s, i) => (
          <div key={s}
            className={`flex items-center gap-3 rounded-lg border px-3.5 py-2 text-[13.5px] transition-all
              ${i === stage ? 'border-line bg-card3 text-ink' : 'border-transparent'}
              ${i < stage ? 'text-ink2' : i > stage ? 'text-mute' : ''}`}>
            <span className="grid h-5 w-5 flex-none place-items-center text-xs">
              {i < stage ? <span className="text-ok">✓</span>
                : i === stage ? <span className="h-[13px] w-[13px] animate-spin rounded-full border-2 border-line border-t-accent2" />
                : null}
            </span>
            {s}
          </div>
        ))}
      </div>
    </section>
  );
}
