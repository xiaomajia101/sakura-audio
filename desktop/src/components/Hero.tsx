interface Props {
  onLoadDemo: () => void;
  onFocusBrief: () => void;
}

/** 空状态首屏 */
export default function Hero({ onLoadDemo, onFocusBrief }: Props) {
  const steps = ['① Brief', '② 文案', '③ 脚本', '④ 分镜', '⑤ 图像 / 视频', '⑥ 导出'];
  return (
    <section className="animate-rise rounded-2xl border border-linesoft bg-gradient-to-b from-card2 to-card px-10 py-16 text-center shadow-[0_10px_34px_rgba(3,6,18,0.45)] max-md:px-5 max-md:py-10"
      style={{ backgroundImage: 'radial-gradient(700px 300px at 70% -20%, rgba(124,92,255,0.2), transparent 60%)' }}>
      <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent2/30 bg-accent2/10 px-3.5 py-1.5 text-xs font-semibold text-accent2">
        ✦ AI VIDEO AD GENERATOR
      </div>
      <h1 className="bg-gradient-to-r from-white via-[#a5b4fc] to-[#67e8f9] bg-clip-text text-4xl font-extrabold leading-tight text-transparent max-md:text-2xl">
        输入文案，一键生成<br />完整 AI 视频广告方案
      </h1>
      <p className="mx-auto mt-4 max-w-[560px] text-[15px] text-mute">
        粘贴一段产品介绍，AdCraft 自动完成文案润色、视频脚本、分镜设计、图片与视频提示词，并打包成可直接交付的方案。
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-2 text-[13px] text-ink2">
        {steps.map((s, i) => (
          <span key={s} className="flex items-center gap-2">
            {i > 0 && <span className="text-[#39456f]">→</span>}
            <span className="rounded-full border border-line bg-card3 px-3.5 py-1.5">{s}</span>
          </span>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button className="btn btn-primary" onClick={onFocusBrief}>开始创建方案</button>
        <button className="btn btn-ghost" onClick={onLoadDemo}>查看演示案例</button>
      </div>
    </section>
  );
}
