import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";
import { encrypt } from "@/lib/crypto";

const WEBHOOK_PROVIDERS = ["slack", "discord", "zapier", "make", "webhooks", "custom_api", "telegram"];
const Body = z.object({ provider: z.enum(WEBHOOK_PROVIDERS as [string, ...string[]]), url: z.string().url().startsWith("https://").max(500) });

export async function POST(req: Request) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "Enter a valid https:// URL" }, { status: 400 });
  const { error } = await sb.from("integrations").upsert({ user_id: user.id, provider: p.data.provider, status: "connected", config_encrypted: encrypt(JSON.stringify({ url: p.data.url })) }, { onConflict: "user_id,provider" });
  return error ? Response.json({ error: error.message }, { status: 500 }) : Response.json({ ok: true });
}
export async function DELETE(req: Request) {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const provider = new URL(req.url).searchParams.get("provider") ?? "";
  await sb.from("integrations").delete().eq("provider", provider).eq("user_id", user.id);
  return Response.json({ ok: true });
}
