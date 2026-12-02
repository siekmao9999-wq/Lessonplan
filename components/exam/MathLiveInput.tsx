'use client';

import React, { useEffect, useRef } from 'react';
import type { MathfieldElement } from 'mathlive';

let mathliveLoader: Promise<void> | null = null;

function ensureMathLiveLoaded(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (!mathliveLoader) {
    mathliveLoader = import('mathlive').then((mod) => {
      const MFE = mod.MathfieldElement;
      if (MFE) {
        MFE.fontsDirectory = '/mathlive-fonts';
        MFE.soundsDirectory = null;
      }
    });
  }
  return mathliveLoader;
}

export interface MathLiveHandle {
  insertTemplate: (tpl: string) => void;
  focus: () => void;
}

interface MathLiveInputProps {
  value: string;
  onChange: (latex: string) => void;
  onFocusField?: (handle: MathLiveHandle) => void;
  autoFocus?: boolean;
  placeholder?: string;
  className?: string;
}

export function MathLiveInput({
  value,
  onChange,
  onFocusField,
  autoFocus = false,
  placeholder = '',
  className = '',
}: MathLiveInputProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mfRef = useRef<MathfieldElement | null>(null);
  const onChangeRef = useRef(onChange);
  const onFocusRef = useRef(onFocusField);
  const latestValueRef = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    onFocusRef.current = onFocusField;
  }, [onFocusField]);

  useEffect(() => {
    latestValueRef.current = value;
  }, [value]);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;

    ensureMathLiveLoaded().then(() => {
      if (cancelled || !hostRef.current) return;

      const mf = document.createElement('math-field') as MathfieldElement;
      mf.style.width = '100%';
      mf.style.minWidth = '72px';
      mf.style.display = 'block';
      mf.style.padding = '5px 8px';
      mf.style.borderRadius = '8px';
      mf.style.border = '1px solid #93c5fd';
      mf.style.backgroundColor = '#ffffff';
      mf.style.color = '#020617';
      mf.mathVirtualKeyboardPolicy = 'manual';
      mf.smartFence = true;
      mf.smartSuperscript = true;
      if (placeholder) {
        mf.setAttribute('placeholder', placeholder);
      }
      mf.value = latestValueRef.current || '';

      const handle: MathLiveHandle = {
        insertTemplate: (tpl: string) => {
          mf.focus();
          mf.executeCommand([
            'insert',
            tpl,
            { insertionMode: 'replaceSelection', selectionMode: 'placeholder' },
          ]);
          const nextLatex = mf.getValue('latex');
          latestValueRef.current = nextLatex;
          onChangeRef.current(nextLatex);
        },
        focus: () => {
          mf.focus();
        },
      };

      const handleInput = () => {
        const nextLatex = mf.getValue('latex');
        latestValueRef.current = nextLatex;
        onChangeRef.current(nextLatex);
      };

      const handleFocus = () => {
        onFocusRef.current?.(handle);
      };

      mf.addEventListener('input', handleInput);
      mf.addEventListener('focus', handleFocus);

      host.innerHTML = '';
      host.appendChild(mf);
      mfRef.current = mf;

      // Register handle immediately so toolbar buttons work even before user clicks inside
      onFocusRef.current?.(handle);

      if (autoFocus) {
        requestAnimationFrame(() => mf.focus());
      }
    });

    return () => {
      cancelled = true;
      if (mfRef.current) {
        mfRef.current.remove();
        mfRef.current = null;
      }
    };
  }, [autoFocus, placeholder]);

  // Sync external prop changes without breaking cursor when user is typing
  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return;
    if (mf.getValue('latex') !== value) {
      mf.setValue(value || '', { silenceNotifications: true });
    }
  }, [value]);

  return (
    <div
      ref={hostRef}
      className={`mathlive-host inline-block align-middle min-w-[96px] ${className}`}
    />
  );
}
