import * as D from '@radix-ui/react-dialog';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from './ui';

export function Dialog({ open, onOpenChange, title, description, children, wide }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; description?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="animate-fade fixed inset-0 z-40 flex items-end justify-center overflow-y-auto bg-foreground/45 backdrop-blur-[2px] sm:items-center sm:p-6">
        <D.Content dir="rtl" aria-describedby={undefined}
          className={`animate-in relative z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-2xl border bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-elevated sm:max-h-[calc(100dvh-3rem)] sm:rounded-2xl sm:p-6 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}>
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted sm:hidden" />
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <D.Title className="text-lg font-bold">{title}</D.Title>
              {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
            </div>
            <D.Close className="-m-1 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="بستن"><X className="h-5 w-5" /></D.Close>
          </div>
          {children}
        </D.Content>
        </D.Overlay>
      </D.Portal>
    </D.Root>
  );
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirmText = 'تأیید', onConfirm, loading, tone = 'destructive' }: {
  open: boolean; onOpenChange: (v: boolean) => void; title: string; description: string; confirmText?: string; onConfirm: () => void; loading?: boolean; tone?: 'destructive' | 'default';
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="animate-fade fixed inset-0 z-40 flex items-center justify-center bg-foreground/45 p-4 backdrop-blur-[2px]">
        <D.Content dir="rtl" aria-describedby={undefined} className="animate-in relative z-50 w-full max-w-md rounded-2xl border bg-card p-5 shadow-elevated sm:p-6">
          <div className="flex gap-4">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone === 'destructive' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}><AlertTriangle className="h-5 w-5" /></div>
            <div><D.Title className="text-lg font-bold">{title}</D.Title><p className="mt-1.5 text-sm leading-7 text-muted-foreground">{description}</p></div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>انصراف</Button>
            <Button variant={tone === 'destructive' ? 'destructive' : 'default'} loading={loading} onClick={onConfirm}>{confirmText}</Button>
          </div>
        </D.Content>
        </D.Overlay>
      </D.Portal>
    </D.Root>
  );
}
