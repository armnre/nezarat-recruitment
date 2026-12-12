import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/** نوار هشدار هنگام قطع اینترنت؛ با وصل شدن دوباره خودکار پنهان می‌شود. */
export function OfflineBanner() {
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine);
  useEffect(() => {
    const on = () => setOffline(false); const off = () => setOffline(true);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-destructive px-4 py-2 text-center text-sm font-medium text-destructive-foreground pt-[max(0.5rem,env(safe-area-inset-top))]">
      <WifiOff className="h-4 w-4 shrink-0" />اتصال اینترنت قطع است؛ تغییرات پس از وصل شدن دوباره ذخیره می‌شوند.
    </div>
  );
}
