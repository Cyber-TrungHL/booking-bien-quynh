import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/** Error Boundary: bắt lỗi render, hiển thị thông báo thân thiện thay vì trắng trang. */
export class ErrorBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[BOOKING BIỂN QUỲNH] Lỗi giao diện:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback;
    return (
      <div role="alert" className="mx-auto my-16 max-w-lg rounded-3xl border border-red-200 bg-white p-8 text-center shadow-soft">
        <p className="text-4xl">🌊</p>
        <h2 className="mt-3 text-xl font-bold text-ocean-deep">Có lỗi xảy ra khi hiển thị trang</h2>
        <p className="mt-2 text-sm text-muted">{this.state.error.message}</p>
        <div className="mt-6 flex justify-center gap-2">
          <button className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold" onClick={() => this.setState({ error: null })}>
            Thử lại
          </button>
          <button
            className="rounded-full bg-ocean px-5 py-2.5 text-sm font-semibold text-white"
            onClick={() => {
              window.location.hash = '#/';
              window.location.reload();
            }}
          >
            Về trang chủ
          </button>
        </div>
      </div>
    );
  }
}
