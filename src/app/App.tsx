import { useEffect, useState } from 'react';
import { HashRouter } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { ErrorBoundary } from './ErrorBoundary';
import { Preloader } from '@/components/animations/Preloader';
import { AppRoutes } from '@/routes/AppRoutes';
import { TooltipProvider } from '@/components/ui/primitives';
import { ensureSeeded } from '@/database/seed';
import { useReducedMotion } from '@/hooks/useMotion';
import { SeoManager } from './SeoManager';

type Phase = 'loading' | 'ready' | 'error';

export default function App() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showPreloader, setShowPreloader] = useState(true);
  const reduced = useReducedMotion();

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduced);
  }, [reduced]);

  useEffect(() => {
    let cancelled = false;
    const steps: Promise<unknown>[] = [
      ensureSeeded().then(() => !cancelled && setProgress((p) => Math.max(p, 70))),
      (document.fonts?.ready ?? Promise.resolve()).then(() => !cancelled && setProgress((p) => Math.max(p, 40))),
    ];
    Promise.all(steps)
      .then(() => {
        if (cancelled) return;
        setProgress(100);
        setPhase('ready');
      })
      .catch((e: unknown) => {
        console.error(e);
        setError(e instanceof Error ? e.message : String(e));
        setPhase('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (phase === 'error') {
    return (
      <div className="grid min-h-dvh place-items-center bg-ocean-deep p-6 text-center text-white">
        <div className="max-w-md">
          <h1 className="text-2xl font-bold">Không khởi tạo được dữ liệu</h1>
          <p className="mt-3 text-white/75">
            Trình duyệt có thể đang chặn IndexedDB (chế độ ẩn danh hoặc bộ nhớ đầy). Chi tiết: {error}
          </p>
          <button className="mt-6 rounded-full bg-sunset px-6 py-3 font-semibold text-navy" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
        <TooltipProvider delayDuration={200}>
          <HashRouter>
            {phase === 'ready' && (
              <>
                <SeoManager />
                <AppRoutes />
              </>
            )}
            {showPreloader && <Preloader progress={progress} ready={phase === 'ready'} onDone={() => setShowPreloader(false)} />}
          </HashRouter>
          <Toaster position="top-center" richColors closeButton toastOptions={{ className: 'font-sans' }} />
        </TooltipProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
