import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface LightboxModalProps {
  src: string;
  alt: string;
  caption: string;
  onClose: () => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({ src, alt, caption, onClose }) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!src) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo preview"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-5 gap-3 bg-black/90"
    >
      <button
        ref={closeBtnRef}
        type="button"
        aria-label="Close photo"
        onClick={onClose}
        className="fixed top-4 right-4 w-10 h-10 rounded-full bg-white text-slate-900 flex items-center justify-center font-bold shadow-lg cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="max-w-full max-h-[78vh] rounded-xl shadow-2xl object-contain"
      />
      {caption && (
        <div className="text-sm text-center max-w-lg text-slate-200 leading-relaxed">{caption}</div>
      )}
    </div>
  );
};
