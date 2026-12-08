"use client";

import { CircleAlert, X } from "lucide-react";
import { useEffect } from "react";

import type { Toast } from "./useHeating";

export function Toaster({ toast, onDismiss }: { toast: Toast | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(onDismiss, 6_000);
    return () => clearTimeout(id);
  }, [toast, onDismiss]);

  return (
    <div aria-live="assertive" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
      {toast && (
        <div key={toast.id} role="alert" className="pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl bg-fg py-3 pl-4 pr-2 text-sm text-bg shadow-[var(--shadow)]">
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="flex-1">{toast.text}</p>
          <button type="button" onClick={onDismiss} aria-label="Melding sluiten" className="-my-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
