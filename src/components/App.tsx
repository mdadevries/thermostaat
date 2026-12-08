"use client";

import { CalendarClock, Layers, Settings, Thermometer, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { NowScreen } from "./NowScreen";
import { Placeholder } from "./Placeholder";
import { SettingsScreen } from "./SettingsScreen";
import { Toaster } from "./Toaster";
import { staleAfterMs, useHeating, useNow } from "./useHeating";

type Tab = "nu" | "schema" | "verdiepingen" | "instellingen";
const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "nu", label: "Nu", icon: Thermometer },
  { id: "schema", label: "Schema", icon: CalendarClock },
  { id: "verdiepingen", label: "Verdiepingen", icon: Layers },
  { id: "instellingen", label: "Instellingen", icon: Settings },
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
  const heating = useHeating();
  const [tab, setTab] = useState<Tab>("nu");
  const now = useNow(1_000);
  const { state, provider } = heating;
  const stale = !!state && !!provider && now - state.updatedAt > staleAfterMs(provider.kind);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <div className="tone min-h-dvh" data-heating={state?.heating && !stale ? "true" : "false"}>
      <div className="mx-auto flex min-h-dvh max-w-md flex-col">
        <header className="safe-top px-5 pb-2">
          <div className="flex items-center gap-2">
            <h1 className="text-[22px] font-bold tracking-tight">{tab === "nu" ? "Verwarming" : TABS.find((t) => t.id === tab)?.label}</h1>
            {provider?.kind === "simulatie" && <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">Simulatie</span>}
          </div>
          {state && (
            <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted" aria-live="polite">
              <span className={`h-2 w-2 rounded-full ${stale ? "bg-warn" : "bg-ok"}`} aria-hidden="true" />
              {stale ? `Geen verbinding, gegevens van ${ago(now - state.updatedAt)}` : `Bijgewerkt ${ago(now - state.updatedAt)}`}
            </p>
          )}
        </header>

        <main className="flex-1 pb-28">
          {tab === "nu" && <NowScreen heating={heating} now={now} stale={stale} />}
          {tab === "schema" && (
            <Placeholder icon={CalendarClock} title="Weekschema">
              Hier zet je straks per dag de tijden en temperaturen, als blokken die je kunt verschuiven.
            </Placeholder>
          )}
          {tab === "verdiepingen" && (
            <Placeholder icon={Layers} title="Per verdieping">
              Komt zodra er slimme radiatorknoppen op jouw verdieping hangen. Tot die tijd regelt de thermostaat het hele huis.
            </Placeholder>
          )}
          {tab === "instellingen" && <SettingsScreen provider={provider} />}
        </main>
      </div>

      <nav aria-label="Hoofdmenu" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-[color-mix(in_oklab,var(--bg)_82%,transparent)] backdrop-blur-xl">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => setTab(id)}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${active ? "text-fg" : "text-muted"}`}
                >
                  <Icon size={22} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                  {label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <Toaster toast={heating.toast} onDismiss={heating.dismissToast} />
    </div>
  );
}
