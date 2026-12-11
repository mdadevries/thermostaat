"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { useEffect } from "react";

import type { Toast } from "./useHeating";

export function Toaster({ toast, onDismiss }: { toast: Toast | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(onDismiss, toast.kind === "ok" ? 3_500 : 6_000);
    return () => clearTimeout(id);
  }, [toast, onDismiss]);

  const Icon = toast?.kind === "ok" ? CircleCheck : CircleAlert;

  return (
    <div
      aria-live={toast?.kind === "fout" ? "assertive" : "polite"}
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 lg:bottom-8"
    >
      {toast && (
        <div
          key={toast.id}
          role={toast.kind === "fout" ? "alert" : "status"}
          className="toast-in pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl bg-fg py-3 pl-4 pr-2 text-sm text-bg shadow-[var(--shadow)]"
        >
          <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p className="flex-1 py-px">{toast.text}</p>
          <button type="button" onClick={onDismiss} aria-label="Melding sluiten" className="-my-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
