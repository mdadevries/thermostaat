import { redirect } from "next/navigation";
import { connection } from "next/server";

import { hasSession } from "@/lib/server/session";

import { ConfigError } from "../config-error";

export default async function Login({ searchParams }: { searchParams: Promise<{ fout?: string }> }) {
  await connection();
  try {
    if (await hasSession()) redirect("/");
  } catch (e) {
    if (e instanceof Error && e.message.includes("ontbreekt")) return <ConfigError message={e.message} />;
    throw e;
  }
  const { fout } = await searchParams;

  return (
    <main className="tone safe-top mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <div aria-hidden="true" className="glow pointer-events-none fixed inset-x-0 top-[-20vh] mx-auto h-[70vh] max-w-xl" />
      <h1 className="relative text-[28px] font-semibold tracking-tight">Verwarming</h1>
      <p className="relative mt-1 text-muted">Vul het wachtwoord van het huis in.</p>
      <form method="post" action="/api/login" className="relative mt-8 space-y-3">
        <label htmlFor="wachtwoord" className="sr-only">
          Wachtwoord
        </label>
        <input
          id="wachtwoord"
          name="wachtwoord"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          aria-invalid={fout ? true : undefined}
          aria-describedby={fout ? "fout" : undefined}
          placeholder="Wachtwoord"
          className="h-14 w-full rounded-2xl border border-line bg-surface px-4 text-base shadow-[var(--shadow)] outline-none focus:border-fg"
        />
        {fout && (
          <p id="fout" role="alert" className="text-sm text-danger">
            Dat wachtwoord klopt niet. Probeer het opnieuw.
          </p>
        )}
        <button type="submit" className="h-14 w-full rounded-2xl bg-fg text-base font-semibold text-bg transition active:scale-[0.99]">
          Inloggen
        </button>
      </form>
    </main>
  );
}
