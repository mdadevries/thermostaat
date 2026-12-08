import "server-only";

export type Env = {
  appPassword: string;
  sessionSecret: string;
};

export function getEnv(): Env {
  const appPassword = process.env.APP_PASSWORD ?? "";
  const sessionSecret = process.env.SESSION_SECRET ?? "";
  if (appPassword.length < 8) throw new Error("APP_PASSWORD ontbreekt of is korter dan 8 tekens (Vercel → Settings → Environment Variables)");
  if (sessionSecret.length < 32) throw new Error("SESSION_SECRET ontbreekt of is korter dan 32 tekens");
  return { appPassword, sessionSecret };
}
