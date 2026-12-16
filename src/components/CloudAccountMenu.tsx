import React, { useState } from 'react';
import { Cloud, CloudCheck, CloudOff, Loader2, LogIn, LogOut, RefreshCw } from 'lucide-react';
import type { User } from 'firebase/auth';

export type CloudSyncState = 'signed-out' | 'connecting' | 'syncing' | 'synced' | 'error';

interface CloudAccountMenuProps {
  authReady: boolean;
  user: User | null;
  syncState: CloudSyncState;
  syncError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRetrySync: () => void;
}

export const CloudAccountMenu: React.FC<CloudAccountMenuProps> = ({
  authReady,
  user,
  syncState,
  syncError,
  onSignIn,
  onSignOut,
  onRetrySync,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLoginClick = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 whitespace-nowrap shrink-0"
        aria-label="正在检查云端登录状态"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span className="hidden sm:inline">云端连接中</span>
      </span>
    );
  }

  if (!user) {
    return (
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={handleLoginClick}
          disabled={signingIn}
          data-testid="cloud-signin-btn"
          title="登录 Google 账号，永久保存已认字与绘本进度并支持手机电脑跨设备同步"
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#157A6E] hover:bg-teal-100/80 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {signingIn ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogIn className="h-3.5 w-3.5" />
          )}
          <span>{signingIn ? '登录中…' : '登录云端保存'}</span>
        </button>
        {syncError && (
          <div
            role="alert"
            className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-red-200 bg-white p-3 shadow-lg text-xs text-red-700 z-50"
          >
            {syncError}
          </div>
        )}
      </div>
    );
  }

  const shortName = (user.displayName || user.email?.split('@')[0] || '家长账号').slice(0, 12);
  const initial = Array.from(shortName)[0]?.toUpperCase() || '家';

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        data-testid="cloud-account-btn"
        aria-expanded={menuOpen}
        aria-label={`云端账号 ${shortName}`}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          syncState === 'error'
            ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
            : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
        }`}
      >
        <span className="h-5 w-5 rounded-full bg-[#157A6E] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
          {initial}
        </span>
        <span className="hidden md:inline max-w-[84px] truncate">{shortName}</span>
        {syncState === 'syncing' || syncState === 'connecting' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#157A6E]" />
        ) : syncState === 'error' ? (
          <CloudOff className="h-3.5 w-3.5 text-red-600" />
        ) : (
          <CloudCheck className="h-3.5 w-3.5 text-emerald-600" />
        )}
      </button>

      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg z-50 space-y-3"
            data-testid="cloud-account-popover"
          >
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-slate-900 truncate">
                {user.displayName || '已登录家长账号'}
              </div>
              {user.email && (
                <div className="text-[11px] text-slate-500 truncate">{user.email}</div>
              )}
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-2 text-[11px] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                {syncState === 'syncing' || syncState === 'connecting' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#157A6E]" />
                    <span>正在同步云端…</span>
                  </>
                ) : syncState === 'error' ? (
                  <>
                    <CloudOff className="h-3.5 w-3.5 text-red-600" />
                    <span className="text-red-700">云端同步异常</span>
                  </>
                ) : (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">云端已永久保存</span>
                  </>
                )}
              </span>

              {syncState === 'error' && (
                <button
                  type="button"
                  onClick={() => {
                    onRetrySync();
                    setMenuOpen(false);
                  }}
                  className="inline-flex items-center gap-1 text-[#157A6E] font-semibold hover:underline cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>重试</span>
                </button>
              )}
            </div>

            {syncError && (
              <p className="text-[11px] text-red-600 leading-snug">{syncError}</p>
            )}

            <button
              type="button"
              onClick={async () => {
                setMenuOpen(false);
                await onSignOut();
              }}
              data-testid="cloud-signout-btn"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>退出云端账号</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
