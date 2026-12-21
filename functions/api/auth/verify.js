import { json, now, sha256, randomHex, EMAIL_RE } from "../../_lib/util.js";

// Step 2 of sign-in: check the code and start a session.
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const email = String(b.email || "").trim().toLowerCase(), code = String(b.code || "").trim();
  if (!EMAIL_RE.test(email) || !/^\d{6}$/.test(code)) return json({ error: "Please enter the 6-digit code." }, 400);

  const row = await env.DB.prepare("SELECT code_hash, expires_at, attempts FROM login_codes WHERE email = ?1").bind(email).first();
  if (!row || row.expires_at < now()) return json({ error: "That code has expired. Please ask for a new one." }, 400);
  if (row.attempts >= 5) return json({ error: "Too many wrong tries. Please ask for a new code." }, 429);
  await env.DB.prepare("UPDATE login_codes SET attempts = attempts + 1 WHERE email = ?1").bind(email).run();
  if ((await sha256(`${code}:${email}`)) !== row.code_hash) return json({ error: "That code is not right. Please try again." }, 400);

  await env.DB.prepare("DELETE FROM login_codes WHERE email = ?1").bind(email).run();
  const token = randomHex(32), days = 14;
  await env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?1").bind(now()).run();
  await env.DB.prepare("INSERT INTO sessions (token_hash, email, expires_at) VALUES (?1,?2,?3)").bind(await sha256(token), email, now() + days * 86400).run();
  return json({ ok: true, email }, 200, { "set-cookie": `sw_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${days * 86400}` });
}
