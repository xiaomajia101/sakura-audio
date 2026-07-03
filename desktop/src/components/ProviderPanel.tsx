import { PROVIDER_CATALOG, type ProviderKind } from '../lib/providers';

const KIND_LABELS: Record<ProviderKind, string> = { text: '文案·脚本', image: '图片生成', video: '视频生成' };

/** 模型引擎面板：展示当前 mock 引擎 + 可接入的真实服务 */
export default function ProviderPanel() {
  return (
    <section className="panel">
      <div className="mb-3">
        <h2 className="text-[15.5px] font-semibold">模型引擎</h2>
        <p className="mt-0.5 text-xs text-mute">当前使用内置 Mock 引擎，真实模型接入见 desktop/README.md。</p>
      </div>
      {(['text', 'image', 'video'] as ProviderKind[]).map((kind) => {
        const providers = PROVIDER_CATALOG.filter((p) => p.kinds.includes(kind));
        const active = providers.find((p) => p.ready) ?? providers[0];
        const alts = providers.filter((p) => p !== active).map((p) => p.name).join(' · ');
        return (
          <div key={kind} className="flex items-center gap-3 border-b border-linesoft py-2.5 last:border-0">
            <span className="w-[60px] flex-none text-xs text-mute">{KIND_LABELS[kind]}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold">{active.name}</div>
              {alts && <div className="mt-px text-[11.5px] text-mute">可接入：{alts}</div>}
            </div>
            <span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold tracking-wider
              ${active.ready ? 'border-ok/30 bg-ok/10 text-ok' : 'border-line bg-card3 text-mute'}`}>
              {active.ready ? '已启用' : '待接入'}
            </span>
          </div>
        );
      })}
    </section>
  );
}
