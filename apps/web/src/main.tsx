import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import { Toaster } from './components/toast';
import { ApiError } from './lib/api';
import './index.css';

// خطای بارگیری فایل‌های صفحه پس از انتشار نسخهٔ جدید → یک بار تازه‌سازی خودکار به‌جای صفحهٔ سفید
window.addEventListener('vite:preloadError', (e) => {
  e.preventDefault();
  if (!sessionStorage.getItem('chunk-reloaded')) { sessionStorage.setItem('chunk-reloaded', '1'); window.location.reload(); }
});
// پاک کردن پارامتر کمکی تازه‌سازی از نشانی
if (location.search.includes('_r=')) {
  const u = new URL(location.href); u.searchParams.delete('_r'); history.replaceState(history.state, '', u.toString());
}

const qc = new QueryClient({
  defaultOptions: {
    queries: { retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2, refetchOnWindowFocus: false },
  },
});

const rootEl = document.getElementById('root')!;
rootEl.setAttribute('data-booted', '1');
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <App />
        <Toaster />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
