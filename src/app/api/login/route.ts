import { sameOrigin, seeOther } from "@/lib/server/http";
import { passwordMatches, startSession } from "@/lib/server/session";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return seeOther("/login?fout=1");
  const form = await req.formData().catch(() => null);
  const password = String(form?.get("wachtwoord") ?? "");
  if (!password || !(await passwordMatches(password))) {
    // Kleine vertraging maakt raden een stuk trager.
    await new Promise((r) => setTimeout(r, 800));
    return seeOther("/login?fout=1");
  }
  await startSession();
  return seeOther("/");
}
