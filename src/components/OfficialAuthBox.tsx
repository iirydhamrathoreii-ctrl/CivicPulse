import React, { useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import { I18N } from '../data/i18n';
import type { Lang } from '../types/civic';

interface OfficialAuthBoxProps {
  lang: Lang;
  isUnlocked: boolean;
  onUnlock: (pass: string) => Promise<boolean>;
  onLock: () => void;
  onToast: (msg: string) => void;
}

export const OfficialAuthBox: React.FC<OfficialAuthBoxProps> = ({
  lang,
  isUnlocked,
  onUnlock,
  onLock,
  onToast,
}) => {
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const dict = I18N[lang];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pass.trim() || busy) return;
    setBusy(true);
    const ok = await onUnlock(pass);
    setBusy(false);
    setPass('');
    if (ok) {
      onToast(dict.unlockedMsg);
    } else {
      onToast(dict.badPass);
    }
  };

  if (isUnlocked) {
    return (
      <div
        className="mt-3 rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: 'var(--greenSoft)', borderColor: 'var(--green)' }}
      >
        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--green)' }}>
          <Unlock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{dict.unlockedOk}</span>
        </div>
        <button
          type="button"
          onClick={onLock}
          className="px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          style={{ borderColor: 'var(--green)', color: 'var(--green)', backgroundColor: 'transparent' }}
        >
          {dict.lockBtn}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-xl border p-3.5"
      style={{ backgroundColor: 'var(--card)', borderColor: 'var(--line)' }}
    >
      <label className="flex items-center gap-1.5 text-xs font-semibold mb-2" style={{ color: 'var(--ink)' }}>
        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{dict.authLbl}</span>
      </label>
      <div className="flex items-center gap-2">
        <input
          type="password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          autoComplete="new-password"
          aria-label={dict.authLbl}
          placeholder="••••••••"
          className="flex-1 min-w-0 rounded-lg border px-3 py-2 text-sm"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--line)',
            color: 'var(--ink)',
          }}
        />
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: 'var(--green)', color: 'var(--onb)' }}
        >
          {busy ? '...' : dict.unlockBtn}
        </button>
      </div>
    </form>
  );
};
