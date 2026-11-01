import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, PointerEvent } from 'react';

type AboutState = 'closed' | 'preview' | 'pinned' | 'dismissed';
const storageKey = 'nicole-sun:about-pinned';

function readPinnedState(): AboutState {
  try {
    return sessionStorage.getItem(storageKey) === 'true' ? 'pinned' : 'closed';
  } catch {
    return 'closed';
  }
}

export function useAboutPanel() {
  const [state, setState] = useState<AboutState>(readPinnedState);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pointerInside = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOpen = state === 'preview' || state === 'pinned';

  function cancelClose() {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function closePreview() {
    setState((current) => current === 'pinned' ? current : 'closed');
  }

  function onPointerEnter(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return;
    pointerInside.current = true;
    cancelClose();
    setState((current) => current === 'pinned' ? current : 'preview');
  }

  function onPointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return;
    pointerInside.current = false;
    const focused = document.activeElement;
    if (state !== 'dismissed' && focused && event.currentTarget.contains(focused) && focused.matches(':focus-visible')) return;
    // Allow the pointer to cross the moving edge without flickering closed.
    cancelClose();
    closeTimer.current = setTimeout(closePreview, 140);
  }

  function onFocus(event: FocusEvent<HTMLDivElement>) {
    if (!event.target.matches(':focus-visible')) return;
    cancelClose();
    setState((current) => current === 'closed' ? 'preview' : current);
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget) && !pointerInside.current) {
      cancelClose();
      closePreview();
    }
  }

  function togglePin() {
    cancelClose();
    // Dismissal suppresses hover until the pointer leaves the control.
    setState((current) => current === 'pinned' ? 'dismissed' : 'pinned');
  }

  useEffect(() => {
    try {
      if (state === 'pinned') sessionStorage.setItem(storageKey, 'true');
      else sessionStorage.removeItem(storageKey);
    } catch {
      // Hover and pinning still work when browser storage is unavailable.
    }
  }, [state]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      cancelClose();
      setState('dismissed');
      triggerRef.current?.focus({ preventScroll: true });
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setState(readPinnedState());
    }
    window.addEventListener('pageshow', onPageShow);
    return () => {
      cancelClose();
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  return { isOpen, isPinned: state === 'pinned', triggerRef, togglePin, onPointerEnter, onPointerLeave, onFocus, onBlur };
}

export type AboutPanelController = ReturnType<typeof useAboutPanel>;
