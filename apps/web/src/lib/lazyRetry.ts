import { lazy, type ComponentType } from 'react';

/**
 * بارگذاری تنبل با تلاش مجدد: اگر فایل صفحه (chunk) به‌خاطر نسخهٔ قدیمی کش‌شده یا قطعی لحظه‌ای شبکه
 * بارگیری نشود، یک بار دیگر تلاش می‌کند و در صورت شکست، صفحه را یک‌بار خودکار تازه می‌کند
 * تا کاربر هرگز با صفحهٔ سفید روبه‌رو نشود.
 */
export function lazyRetry<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      return await load();
    } catch {
      await new Promise((r) => setTimeout(r, 400));
      try {
        const m = await load();
        sessionStorage.removeItem('chunk-reloaded');
        return m;
      } catch (e) {
        if (!sessionStorage.getItem('chunk-reloaded')) {
          sessionStorage.setItem('chunk-reloaded', '1');
          window.location.reload();
          return new Promise<{ default: T }>(() => {});
        }
        throw e;
      }
    }
  });
}
