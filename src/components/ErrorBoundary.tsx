import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = '页面加载遇到异常，请刷新重试。';
    if (error?.message) {
      if (error.message.includes('Quota exceeded')) {
        friendly = '今日云端同步免费额度已达上限，将于次日自动恢复，本地学习记录仍会继续保留。';
      } else if (error.message.includes('Missing or insufficient permissions')) {
        friendly = '云端账号权限校验未通过，请重新登录 Google 账号后再试。';
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F9F8] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 text-center">
            <h1 className="text-lg font-bold text-slate-900">字趣启蒙 · 临时恢复提示</h1>
            <p className="text-sm text-slate-600 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center rounded-xl bg-[#157A6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F5E55] transition-colors cursor-pointer"
            >
              刷新页面
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
