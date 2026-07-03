import { useEffect, useRef, useState } from 'react';
import { onToast } from '../lib/toast';

export default function Toast() {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number>();

  useEffect(() => onToast((m) => {
    setMsg(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 2200);
  }), []);

  return (
    <div
      role="status"
      className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-line bg-card3 px-5 py-2.5
        text-[13px] font-semibold shadow-[0_10px_34px_rgba(3,6,18,0.45)] transition-all duration-300
        ${msg ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 translate-y-4'}`}
    >
      {msg}
    </div>
  );
}
