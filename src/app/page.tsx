import { redirect } from "next/navigation";
import { connection } from "next/server";

import { App } from "@/components/App";
import { hasSession } from "@/lib/server/session";

import { ConfigError } from "./config-error";

export default async function Home() {
  await connection(); // altijd per verzoek renderen (cookie + env)
  let ok: boolean;
  try {
    ok = await hasSession();
  } catch (e) {
    return <ConfigError message={e instanceof Error ? e.message : String(e)} />;
  }
  if (!ok) redirect("/login");
  return <App />;
}
