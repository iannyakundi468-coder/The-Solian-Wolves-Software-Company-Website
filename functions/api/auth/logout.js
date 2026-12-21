import { json, getCookie, sha256 } from "../../_lib/util.js";
export async function onRequestPost({ request, env }) {
  const t = getCookie(request, "sw_session");
  if (t) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?1").bind(await sha256(t)).run();
  return json({ ok: true }, 200, { "set-cookie": "sw_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0" });
}
