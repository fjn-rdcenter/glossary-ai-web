"use client";

import { useRef } from "react";

/**
 * Handlers for the content of a dialog that has no trigger of its own: closing it gives the focus back to what had
 * it, or to `fallback` when that is gone or could not keep the focus.
 */
export function useReturnFocus(fallback?: () => HTMLElement | null) {
  const opener = useRef<HTMLElement | null>(null);

  return {
    onOpenAutoFocus: () => {
      const active = document.activeElement;
      opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      const target = opener.current?.isConnected ? opener.current : fallback?.();
      target?.focus();
    },
  };
}
