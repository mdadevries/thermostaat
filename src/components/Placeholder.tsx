import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function Placeholder({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-8 pt-24 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface text-muted shadow-[var(--shadow)]">
        <Icon size={28} strokeWidth={1.8} aria-hidden="true" />
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-xs text-[15px] text-muted">{children}</p>
    </div>
  );
}
