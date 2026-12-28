// maemae push: the database pokes this function when a trade, surprise pack or cat hunt
// is created or answered; it looks the row up itself and notifies the right phone.
// Secrets: VAPID_PUBLIC, VAPID_PRIVATE (supabase secrets set ...). Deployed with --no-verify-jwt.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.110.0";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
webpush.setVapidDetails("https://adahardal.github.io/maemae/", Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);

const name = async (id: string) =>
  (await sb.from("profiles").select("name").eq("id", id).maybeSingle()).data?.name ?? "Arkadaşın";

Deno.serve(async (req) => {
  const { table, id } = await req.json().catch(() => ({}));
  if (!["trades", "packs", "hunts"].includes(table) || !id) return new Response("skip");
  const { data: row } = await sb.from(table).select("*").eq("id", id).maybeSingle();
  if (!row) return new Response("skip");

  let to = "", title = "", body = "";
  if (table === "trades" && row.status === "pending") {
    to = row.to_user;
    title = row.want_card ? "🔄 Yeni takas teklifi" : "🎁 Sana bir kart hediye edildi";
    body = `${await name(row.from_user)}: ${row.offer_name}${row.want_card ? " ⇄ " + row.want_name : ""}`;
  } else if (table === "trades" && row.status === "accepted") {
    to = row.from_user; title = "✅ Teklifin kabul edildi"; body = `${await name(row.to_user)} teklifini kabul etti!`;
  } else if (table === "packs" && row.status === "pending") {
    to = row.to_user; title = "🎁 Sürpriz paket!"; body = `${await name(row.from_user)} sana kapalı bir paket gönderdi`;
  } else if (table === "hunts" && row.status === "active") {
    to = row.to_user; title = "🔎 Kedi avı başladı!"; body = `${await name(row.from_user)} senin için bir kedi sakladı`;
  } else if (table === "hunts" && row.status === "found") {
    to = row.from_user; title = "🔎 Kedin bulundu!"; body = `${await name(row.to_user)} sakladığın kediyi buldu 🎉`;
  } else return new Response("skip");

  // the same row and status is announced once, however often the function is called
  const { error: dup } = await sb.from("push_log").insert({ key: `${table}:${id}:${row.status}` });
  if (dup) return new Response("already sent");

  const { data: subs } = await sb.from("push_subs").select("*").eq("user_id", to);
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title, body }));
    } catch (e) {
      if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint);
    }
  }));
  return new Response("ok");
});
