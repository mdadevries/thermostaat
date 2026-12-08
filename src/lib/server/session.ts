import "server-only";

import { cookies } from "next/headers";

import { seal, unseal } from "./crypto";
import { getEnv } from "./env";

export const SESSION_COOKIE = "thermostaat_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 180; // half jaar, daarna opnieuw het wachtwoord

type Session = { ok: true; v: number };

/** Verandert het wachtwoord, dan vervallen alle oude sessies vanzelf. */
async function passwordVersion(password: string): Promise<number> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(password));
  return new DataView(digest).getUint32(0);
}

export async function hasSession(): Promise<boolean> {
  const env = getEnv();
  const store = await cookies();
  const s = await unseal<Session>(store.get(SESSION_COOKIE)?.value, env.sessionSecret);
  return !!s?.ok && s.v === (await passwordVersion(env.appPassword));
}

export async function startSession(): Promise<void> {
  const env = getEnv();
  const store = await cookies();
  const token = await seal({ ok: true, v: await passwordVersion(env.appPassword) }, env.sessionSecret, SESSION_MAX_AGE);
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Vergelijkt zonder dat de looptijd verraadt hoeveel tekens kloppen. */
export async function passwordMatches(input: string): Promise<boolean> {
  const env = getEnv();
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(input)),
    crypto.subtle.digest("SHA-256", enc.encode(env.appPassword)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
