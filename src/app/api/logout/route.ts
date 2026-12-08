import { sameOrigin, seeOther } from "@/lib/server/http";
import { endSession } from "@/lib/server/session";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return seeOther("/");
  await endSession();
  return seeOther("/login");
}
