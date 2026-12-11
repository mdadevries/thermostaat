"use client";

import { useState } from "react";

import { MockProvider } from "@/lib/heating/mock-provider";
import type { HeatingProvider } from "@/lib/heating/types";

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div>
        <p className="text-[15px] font-semibold">{title}</p>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full transition-colors ${checked ? "bg-fg" : "bg-surface-2"}`}
    >
      <span className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-[24px]" : "translate-x-1"}`} />
    </button>
  );
}

export function SettingsScreen({ provider }: { provider: HeatingProvider | null }) {
  const mock = provider instanceof MockProvider ? provider : null;
  const [, force] = useState(0);
  const refresh = () => force((n) => n + 1);

  return (
    <div className="space-y-6 px-5 pt-2 lg:max-w-xl lg:px-0 lg:pt-6">
      {mock && (
        <section aria-labelledby="sim">
          <h2 id="sim" className="mb-2 px-1 text-sm font-semibold text-muted">
            Simulatie
          </h2>
          <div className="divide-y divide-line rounded-3xl bg-surface shadow-[var(--shadow)]">
            <Row title="Sneller opwarmen" hint="Het huis reageert 30 keer zo snel, handig om te testen.">
              <Switch
                label="Sneller opwarmen"
                checked={mock.speed > 1}
                onChange={(v) => {
                  mock.setSpeed(v ? 30 : 1);
                  refresh();
                }}
              />
            </Row>
            <Row title="Verbinding wegvallen" hint="Laat zien wat de app doet als het huis niet bereikbaar is.">
              <Switch
                label="Verbinding wegvallen"
                checked={mock.offline}
                onChange={(v) => {
                  mock.setOffline(v);
                  refresh();
                }}
              />
            </Row>
            <Row title="Opnieuw beginnen" hint="Zet schema en temperatuur terug naar het begin.">
              <button
                type="button"
                onClick={() => {
                  mock.reset();
                  window.location.reload();
                }}
                className="h-11 shrink-0 rounded-full bg-surface-2 px-4 text-sm font-semibold active:scale-95"
              >
                Begin opnieuw
              </button>
            </Row>
          </div>
        </section>
      )}

      <section aria-labelledby="account">
        <h2 id="account" className="mb-2 px-1 text-sm font-semibold text-muted">
          Account
        </h2>
        <form method="post" action="/api/logout" className="rounded-3xl bg-surface shadow-[var(--shadow)]">
          <button type="submit" className="h-14 w-full px-5 text-left text-[15px] font-semibold text-danger">
            Uitloggen
          </button>
        </form>
      </section>
    </div>
  );
}
