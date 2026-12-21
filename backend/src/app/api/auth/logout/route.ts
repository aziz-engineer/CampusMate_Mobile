import { NextResponse } from "next/server";
import { ensureStoreHydrated, persistStore } from "@/lib/data/store";
import { clearServerSessionCookie, getServerSession } from "@/lib/security/session";

export async function POST() {
  try {
    const session = await getServerSession();
    if (session?.userId) {
      const store = await ensureStoreHydrated();
      const target = store.users.find((u) => u.id === session.userId);
      if (target) {
        target.sessionVersion = (target.sessionVersion ?? 1) + 1;
        await persistStore(store);
      }
    }
  } catch {
    // Always clear cookie even if token is expired or store hydration fails
  }
  await clearServerSessionCookie();
  return NextResponse.json({ ok: true });
}
