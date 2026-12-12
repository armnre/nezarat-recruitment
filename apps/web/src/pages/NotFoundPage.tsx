import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  useEffect(() => { document.title = 'صفحه یافت نشد'; }, []);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Compass className="h-8 w-8" /></div>
      <h1 className="text-xl font-bold">صفحهٔ مورد نظر یافت نشد</h1>
      <p className="max-w-sm text-sm leading-7 text-muted-foreground">نشانی واردشده اشتباه است یا این صفحه دیگر وجود ندارد.</p>
      <Link to="/" className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">بازگشت به پیشخوان</Link>
    </div>
  );
}
