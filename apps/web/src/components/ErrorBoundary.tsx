import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

/** به‌جای صفحهٔ سفید، پیام خطا و دکمهٔ تلاش مجدد نشان می‌دهد. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(error: Error) { console.error(error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive"><AlertTriangle className="h-7 w-7" /></div>
        <div><h1 className="text-lg font-bold">بارگذاری صفحه با مشکل روبه‌رو شد</h1><p className="mt-1 text-sm text-muted-foreground">لطفاً دوباره تلاش کنید.</p></div>
        <button className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground" onClick={() => { sessionStorage.removeItem('chunk-reloaded'); window.location.reload(); }}>
          <RotateCw className="h-4 w-4" />تلاش مجدد
        </button>
      </div>
    );
  }
}
