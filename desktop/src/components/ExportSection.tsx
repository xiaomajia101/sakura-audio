import { FolderDown } from 'lucide-react';
import type { Project } from '../types';
import { EXPORT_FILES } from '../lib/exporters';
import { isTauri } from '../lib/tauri';
import Section from './Section';

interface Props {
  project: Project;
  onExportPackage: () => void;
  onExportSingle: (key: string) => void;
}

export default function ExportSection({ onExportPackage, onExportSingle }: Props) {
  return (
    <Section id="sec-export" num="04" title="导出交付"
      sub={isTauri ? '导出完整方案包到本地目录，可直接发给甲方 / 制作团队' : '浏览器模式：打包为 ZIP 下载'}
      right={
        <button className="btn btn-primary px-3.5 py-1.5 text-[12.5px]" onClick={onExportPackage}>
          <FolderDown size={14} /> 导出完整方案包
        </button>
      }>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3.5 max-sm:grid-cols-1">
        {EXPORT_FILES.map((f) => (
          <button key={f.key} onClick={() => onExportSingle(f.key)}
            className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-linesoft bg-bgsoft px-4 py-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-accent hover:shadow-[0_4px_16px_rgba(3,6,18,0.3)]">
            <span className={`grid h-[38px] w-[38px] flex-none place-items-center rounded-[10px] text-[10px] font-extrabold tracking-wide text-white
              ${f.type === 'json' ? 'bg-gradient-to-br from-[#0ea5e9] to-accent2' : 'bg-gradient-to-br from-accent to-[#a78bfa]'}`}>
              {f.type.toUpperCase()}
            </span>
            <span>
              <span className="block text-[13.5px] font-semibold">{f.name}</span>
              <span className="mt-px block text-[11.5px] text-mute">{f.desc}</span>
            </span>
          </button>
        ))}
      </div>
    </Section>
  );
}
