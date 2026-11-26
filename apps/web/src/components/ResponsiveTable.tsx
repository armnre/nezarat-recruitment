import { useLayoutEffect, useRef } from 'react';

/** جدول را در موبایل به کارت‌های عمودی تبدیل می‌کند؛ برچسب هر خانه از سرستون همان ستون خوانده می‌شود. */
export function ResponsiveTable({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const table = ref.current?.querySelector('table');
    if (!table) return;
    const heads = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent?.trim() ?? '');
    table.querySelectorAll('tbody tr').forEach((tr) => {
      Array.from(tr.children).forEach((td, i) => {
        if ((td as HTMLTableCellElement).colSpan > 1) td.setAttribute('data-label', '');
        else td.setAttribute('data-label', heads[i] ?? '');
      });
    });
  });
  return <div ref={ref} className="rtable">{children}</div>;
}
