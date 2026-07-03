import type { ReactNode } from 'react';

interface Props {
  id?: string;
  num: string;
  title: string;
  sub?: string;
  right?: ReactNode;
  children: ReactNode;
  /** 头部与正文之间的附加满宽内容（如任务汇总条） */
  band?: ReactNode;
}

/** 工作区编号 Section 容器 */
export default function Section({ id, num, title, sub, right, band, children }: Props) {
  return (
    <section id={id} className="animate-rise overflow-hidden rounded-2xl border border-linesoft bg-gradient-to-b from-card2 to-card shadow-[0_4px_16px_rgba(3,6,18,0.3)]">
      <div className="flex flex-wrap items-center gap-3 border-b border-linesoft px-5 py-4">
        <span className="grid h-7 w-7 flex-none place-items-center rounded-lg bg-gradient-to-r from-accent to-accent2 text-[13px] font-extrabold text-white shadow-[0_3px_10px_rgba(124,92,255,0.4)]">
          {num}
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-semibold">{title}</h3>
          {sub && <div className="truncate text-xs text-mute">{sub}</div>}
        </div>
        {right && <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>}
      </div>
      {band}
      <div className="p-5">{children}</div>
    </section>
  );
}
