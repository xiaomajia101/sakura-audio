import { Plus, Sparkles, X } from 'lucide-react';
import { useRef } from 'react';
import type { Duration, Lang, ProductImage, StyleId } from '../types';
import { DURATION_PLANS, LANGUAGES, STYLE_DEFS } from '../lib/content';

export interface BriefForm {
  productName: string;
  rawText: string;
  audience: string;
  style: StyleId;
  duration: Duration;
  language: Lang;
}

interface Props {
  form: BriefForm;
  onChange: (patch: Partial<BriefForm>) => void;
  productImages: ProductImage[];
  onAddProductImages: (files: File[]) => void;
  onRemoveProductImage: (id: string) => void;
  generating: boolean;
  onGenerate: () => void;
  onLoadDemo: () => void;
}

const PIMG_BADGE: Record<ProductImage['status'], { cls: string; label: string }> = {
  raw: { cls: 'text-ink2', label: '原图' },
  enhancing: { cls: 'text-accent2', label: 'AI 修饰中' },
  enhanced: { cls: 'text-ok', label: '✓ 已修饰' },
  failed: { cls: 'text-err', label: '修饰失败' },
};

export default function BriefPanel(props: Props) {
  const { form, onChange, productImages, generating } = props;
  const fileRef = useRef<HTMLInputElement>(null);

  const label = 'mb-1.5 block text-[12.5px] font-semibold tracking-wide text-ink2';

  return (
    <section className="panel">
      <div className="mb-4">
        <h2 className="text-[15.5px] font-semibold">创意 Brief</h2>
        <p className="mt-0.5 text-xs text-mute">只需粘贴一段产品介绍，其余交给 AI。</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); props.onGenerate(); }}>
        <div className="mb-4">
          <label className={label} htmlFor="productName">产品 / 服务名称</label>
          <input id="productName" className="input" placeholder="例如：声岛 AirSonic Pro 降噪耳机"
            value={form.productName} onChange={(e) => onChange({ productName: e.target.value })} autoComplete="off" />
        </div>

        <div className="mb-4">
          <label className={label} htmlFor="rawText">原始文案 <span className="text-accent2">*</span></label>
          <textarea id="rawText" rows={7} className="input resize-y"
            placeholder="把产品介绍、卖点、活动信息随意粘贴到这里，AI 会自动整理成广告方案…"
            value={form.rawText} onChange={(e) => onChange({ rawText: e.target.value })} />
        </div>

        <div className="mb-4">
          <label className={label} htmlFor="audience">目标用户</label>
          <input id="audience" className="input" placeholder="例如：25-35 岁通勤上班族"
            value={form.audience} onChange={(e) => onChange({ audience: e.target.value })} autoComplete="off" />
        </div>

        {/* 产品图片 */}
        <div className="mb-4">
          <label className={label}>
            产品图片 <span className="font-normal text-[11px] text-mute">选填 · 上传后 AI 自动修饰，并用于分镜与视频生成</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {productImages.map((im) => (
              <div key={im.id} className="relative aspect-square overflow-hidden rounded-lg border border-line bg-bgsoft" title={im.name}>
                <img src={im.enhancedUrl || im.url} alt={im.name} className="h-full w-full object-cover" />
                {im.status === 'enhancing' && (
                  <div className="absolute inset-0 grid place-items-center bg-bg/60">
                    <span className="h-5 w-5 animate-spin rounded-full border-[2.5px] border-card3 border-t-accent2" />
                  </div>
                )}
                <span className={`absolute bottom-1 left-1 rounded-full border border-white/15 bg-bg/80 px-1.5 py-px text-[9.5px] font-bold backdrop-blur ${PIMG_BADGE[im.status].cls}`}>
                  {PIMG_BADGE[im.status].label}
                </span>
                <button type="button" aria-label="删除"
                  className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-bg/80 text-ink2 hover:bg-err hover:text-white"
                  onClick={() => props.onRemoveProductImage(im.id)}>
                  <X size={11} />
                </button>
              </div>
            ))}
            <button type="button"
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line bg-bgsoft text-[11.5px] text-mute transition-colors hover:border-accent hover:bg-card2 hover:text-ink2"
              onClick={() => fileRef.current?.click()}>
              <Plus size={18} className="text-accent" />
              上传产品图
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              if (files.length) props.onAddProductImages(files);
            }} />
        </div>

        {/* 视频风格 */}
        <div className="mb-4">
          <label className={label}>视频风格</label>
          <div className="flex flex-wrap gap-2" role="radiogroup">
            {Object.values(STYLE_DEFS).map((s) => (
              <button key={s.id} type="button" role="radio" aria-checked={form.style === s.id}
                className={`rounded-full border px-3 py-1.5 text-[12.5px] transition-all
                  ${form.style === s.id
                    ? 'border-accent bg-gradient-to-r from-accent/25 to-accent2/15 text-ink ring-[3px] ring-accent/10'
                    : 'border-line bg-bgsoft text-ink2 hover:border-accent hover:text-ink'}`}
                onClick={() => onChange({ style: s.id })}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* 时长 + 语言 */}
        <div className="mb-4 grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <div>
            <label className={label}>视频长度</label>
            <SegGroup options={Object.keys(DURATION_PLANS).map((d) => ({ value: d, label: `${d}s` }))}
              value={String(form.duration)} onChange={(v) => onChange({ duration: Number(v) as Duration })} />
          </div>
          <div>
            <label className={label}>语言</label>
            <SegGroup options={Object.entries(LANGUAGES).map(([k, v]) => ({ value: k, label: v }))}
              value={form.language} onChange={(v) => onChange({ language: v as Lang })} />
          </div>
        </div>

        <button type="submit" disabled={generating}
          className="w-full cursor-pointer rounded-lg border-0 bg-gradient-to-r from-accent to-accent2 px-4 py-3 text-[15px] font-bold tracking-wide text-white shadow-[0_6px_22px_rgba(124,92,255,0.42)] transition-all hover:-translate-y-px hover:brightness-110 disabled:cursor-wait disabled:opacity-60 disabled:transform-none">
          <Sparkles size={15} className="mr-1 inline -translate-y-px" />
          {generating ? '生成中…' : '一键生成广告方案'}
        </button>
        <button type="button" className="btn btn-ghost mt-2 w-full" onClick={props.onLoadDemo}>
          载入演示案例
        </button>
      </form>
    </section>
  );
}

function SegGroup({ options, value, onChange }: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-0.5 rounded-lg border border-line bg-bgsoft p-[3px]" role="radiogroup">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value}
          className={`flex-1 whitespace-nowrap rounded-[7px] px-1 py-1.5 text-[12.5px] font-semibold transition-all
            ${value === o.value
              ? 'bg-gradient-to-r from-accent to-accent2 text-white shadow-[0_2px_8px_rgba(124,92,255,0.4)]'
              : 'text-mute hover:text-ink2'}`}
          onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
