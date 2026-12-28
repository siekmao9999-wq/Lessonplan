'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Cloud,
  CloudUpload,
  CloudDownload,
  LogIn,
  LogOut,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  X,
  User as UserIcon,
} from 'lucide-react';
import { useFirebase } from '@/components/FirebaseProvider';

interface StatusNotice {
  kind: 'success' | 'info';
  message: string;
  showReload?: boolean;
}

export function FirebaseAuthPanel() {
  const {
    user,
    authReady,
    isSyncing,
    lastError,
    signInWithGoogle,
    logOut,
    syncUpload,
    syncDownload,
    clearError,
  } = useFirebase();

  const [isSigningIn, setIsSigningIn] = useState(false);
  const [notice, setNotice] = useState<StatusNotice | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const canShowAvatar = Boolean(
    user?.photoURL &&
      !avatarFailed &&
      /^https:\/\/lh3\.googleusercontent\.com\//.test(user.photoURL),
  );

  const handleSignIn = async () => {
    setNotice(null);
    clearError();
    setIsSigningIn(true);
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        setNotice({
          kind: 'success',
          message: 'បានភ្ជាប់គណនី Firebase ជោគជ័យ',
        });
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setNotice(null);
    clearError();
    await logOut();
  };

  const handleUpload = async () => {
    setNotice(null);
    clearError();
    const res = await syncUpload();
    if (!res) return;
    if (res.uploaded === 0 && res.skipped === 0) {
      setNotice({
        kind: 'info',
        message: 'មិនទាន់មានទិន្នន័យសម្រាប់រក្សាទុកទេ',
      });
    } else if (res.skipped > 0) {
      setNotice({
        kind: 'success',
        message: `រក្សាទុកបាន ${res.uploaded} ឯកសារ (រំលង ${res.skipped})`,
      });
    } else {
      setNotice({
        kind: 'success',
        message: `បានរក្សាទុក ${res.uploaded} ឯកសារឡើង Cloud`,
      });
    }
  };

  const handleDownload = async () => {
    setNotice(null);
    clearError();
    const res = await syncDownload();
    if (!res) return;
    if (res.downloaded === 0) {
      setNotice({
        kind: 'info',
        message: 'មិនទាន់មានទិន្នន័យលើ Cloud ទេ',
      });
    } else {
      setNotice({
        kind: 'success',
        message: `បានទាញយក ${res.downloaded} ឯកសារពី Cloud`,
        showReload: true,
      });
    }
  };

  return (
    <div className="shrink-0 border-t border-slate-800/90 px-3 py-2 bg-slate-950 space-y-2">
      {!authReady ? (
        <div className="flex items-center gap-2 px-2 py-1.5 text-[11px] text-slate-400">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-sky-400" />
          <span className="truncate">កំពុងភ្ជាប់ Firebase...</span>
        </div>
      ) : !user ? (
        <button
          type="button"
          onClick={handleSignIn}
          disabled={isSigningIn}
          className="w-full flex items-center justify-center gap-2 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-sky-700/70 hover:bg-slate-800 text-slate-200 hover:text-white text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          title="ចូលគណនី Google ដើម្បីរក្សាទុកទិន្នន័យលើ Firebase Cloud"
        >
          {isSigningIn ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400 shrink-0" />
          ) : (
            <LogIn className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          )}
          <span className="truncate">ចូលដោយ Google (Firebase)</span>
        </button>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              {canShowAvatar && user.photoURL ? (
                <Image
                  src={user.photoURL}
                  alt={user.displayName || 'គណនី Google'}
                  width={24}
                  height={24}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-6 h-6 rounded-full border border-slate-700 object-cover shrink-0"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                  <UserIcon className="w-3.5 h-3.5 text-sky-300" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-200 truncate leading-tight">
                  {user.displayName || user.email || 'គណនីគ្រូបង្រៀន'}
                </p>
                <p className="text-[10px] text-emerald-400 flex items-center gap-1 leading-tight">
                  <Cloud className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">Firebase Cloud</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSyncing}
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-slate-900 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              title="ចាកចេញពីគណនី Firebase"
              aria-label="ចាកចេញពីគណនី Firebase"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleUpload}
              disabled={isSyncing}
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800/70 hover:bg-emerald-900/70 text-emerald-200 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
              title="រក្សាទុកទិន្នន័យបច្ចុប្បន្នឡើង Firebase Cloud"
            >
              {isSyncing ? (
                <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              ) : (
                <CloudUpload className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">រក្សាទុក</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={isSyncing}
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg bg-sky-950/60 border border-sky-800/70 hover:bg-sky-900/70 text-sky-200 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
              title="ទាញយកទិន្នន័យពី Firebase Cloud មកម៉ាស៊ីននេះ"
            >
              {isSyncing ? (
                <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              ) : (
                <CloudDownload className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">ទាញយក</span>
            </button>
          </div>
        </div>
      )}

      {lastError && (
        <div className="flex items-start gap-1.5 px-2 py-1.5 rounded-lg bg-rose-950/60 border border-rose-800/70 text-[10px] text-rose-200">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
          <span className="flex-1 min-w-0 break-words leading-snug">{lastError}</span>
          <button
            type="button"
            onClick={clearError}
            className="text-rose-300 hover:text-white cursor-pointer shrink-0"
            aria-label="បិទសារ"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {notice && !lastError && (
        <div className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] text-slate-200 space-y-1.5">
          <div className="flex items-start gap-1.5">
            <CheckCircle2
              className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                notice.kind === 'success' ? 'text-emerald-400' : 'text-sky-400'
              }`}
            />
            <span className="flex-1 min-w-0 break-words leading-snug">{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-slate-400 hover:text-white cursor-pointer shrink-0"
              aria-label="បិទសារ"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {notice.showReload && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full flex items-center justify-center gap-1.5 px-2 py-1 rounded-md bg-sky-900/70 hover:bg-sky-800 border border-sky-700/70 text-sky-100 text-[10px] font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3 shrink-0" />
              <span>ផ្ទុកឡើងវិញដើម្បីបង្ហាញទិន្នន័យ</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
