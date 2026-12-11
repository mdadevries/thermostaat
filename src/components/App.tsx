"use client";

import { CalendarClock, Layers, Settings, Thermometer, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { NowScreen } from "./NowScreen";
import { Placeholder } from "./Placeholder";
import { ScheduleScreen } from "./ScheduleScreen";
import { SettingsScreen } from "./SettingsScreen";
import { Toaster } from "./Toaster";
import { useHeating, useNow } from "./useHeating";

type Tab = "nu" | "schema" | "verdiepingen" | "instellingen";
const TABS: { id: Tab; label: string; title: string; icon: LucideIcon }[] = [
  { id: "nu", label: "Nu", title: "Verwarming", icon: Thermometer },
  { id: "schema", label: "Schema", title: "Weekschema", icon: CalendarClock },
  { id: "verdiepingen", label: "Verdiepingen", title: "Verdiepingen", icon: Layers },
  { id: "instellingen", label: "Instellingen", title: "Instellingen", icon: Settings },
];

function ago(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 10) return "zojuist";
  if (s < 60) return `${s} sec geleden`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min geleden`;
  return `${Math.round(m / 60)} uur geleden`;
}

export function App() {
  const now = useNow(1_000);
  const heating = useHeating(now);
  const [tab, setTab] = useState<Tab>("nu");
  const { state, provider, stale } = heating;
  const current = TABS.find((t) => t.id === tab)!;

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  const navButton = (t: (typeof TABS)[number], variant: "bar" | "top") => {
    const active = tab === t.id;
    const Icon = t.icon;
    return (
      <button
        type="button"
        onClick={() => setTab(t.id)}
        aria-current={active ? "page" : undefined}
        className={
          variant === "bar"
            ? `flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${active ? "text-fg" : "text-muted"}`
            : `flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${active ? "bg-surface text-fg shadow-[var(--shadow)]" : "text-muted hover:text-fg"}`
        }
      >
        <Icon size={variant === "bar" ? 22 : 18} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
        {t.label}
      </button>
    );
  };

  return (
    <div className="tone min-h-dvh" data-heating={state?.heating && !stale ? "true" : "false"}>
      <div className="mx-auto flex min-h-dvh max-w-md flex-col lg:max-w-5xl lg:px-10">
        <header className="safe-top flex items-end justify-between gap-6 px-5 pb-2 lg:px-0 lg:pt-8">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[22px] font-bold tracking-tight lg:text-[28px]">{current.title}</h1>
              {provider?.kind === "simulatie" && <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">Simulatie</span>}
            </div>
            {state && (
              <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
                <span className={`h-2 w-2 rounded-full ${stale ? "bg-warn" : "bg-ok"}`} aria-hidden="true" />
                {stale ? `Geen verbinding, gegevens van ${ago(now - state.updatedAt)}` : `Bijgewerkt ${ago(now - state.updatedAt)}`}
              </p>
            )}
          </div>
          <nav aria-label="Hoofdmenu" className="hidden rounded-full bg-surface-2 p-1 lg:block">
            <ul className="flex gap-1">
              {TABS.map((t) => (
                <li key={t.id}>{navButton(t, "top")}</li>
              ))}
            </ul>
          </nav>
        </header>

        <main className="flex-1 pb-28 lg:pb-12">
          {tab === "nu" && <NowScreen heating={heating} now={now} />}
          {tab === "schema" && <ScheduleScreen heating={heating} now={now} />}
          {tab === "verdiepingen" && (
            <Placeholder icon={Layers} title="Per verdieping">
              Komt zodra er slimme radiatorknoppen op jouw verdieping hangen. Tot die tijd regelt de thermostaat het hele huis.
            </Placeholder>
          )}
          {tab === "instellingen" && <SettingsScreen provider={provider} />}
        </main>
      </div>

      <nav aria-label="Hoofdmenu" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[color-mix(in_oklab,var(--bg)_82%,transparent)] backdrop-blur-xl lg:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map((t) => (
            <li key={t.id}>{navButton(t, "bar")}</li>
          ))}
        </ul>
      </nav>

      {/* Alleen een wijziging in verbinding wordt voorgelezen, niet elke seconde "bijgewerkt". */}
      <p className="sr-only" aria-live="polite">
        {stale ? "Geen verbinding met het huis. De verwarming draait gewoon op de thermostaat." : ""}
      </p>

      <Toaster toast={heating.toast} onDismiss={heating.dismissToast} />
    </div>
  );
}
