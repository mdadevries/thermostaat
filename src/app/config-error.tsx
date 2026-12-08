export function ConfigError({ message }: { message: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <h1 className="text-xl font-semibold">De app is nog niet goed ingesteld</h1>
      <p className="mt-2 text-muted">{message}</p>
      <p className="mt-4 text-sm text-muted">Zet de ontbrekende waarde in Vercel en klik daarna op Redeploy. Zie de README.</p>
    </main>
  );
}
