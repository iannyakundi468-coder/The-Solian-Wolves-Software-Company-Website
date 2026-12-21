import { json, now, sha256, EMAIL_RE } from "../../_lib/util.js";

// Step 1 of sign-in: email a 6-digit code to a company address.
export async function onRequestPost({ request, env }) {
  let b; try { b = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  const email = String(b.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return json({ error: "Please use your @solianwolves.com email address." }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "";
  const t = now();
  const byEmail = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_log WHERE email = ?1 AND created_at > ?2").bind(email, t - 3600).first();
  const byIp = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_log WHERE ip = ?1 AND created_at > ?2").bind(ip, t - 3600).first();
  if (byEmail.n >= 5 || byIp.n >= 20) return json({ error: "Too many attempts. Please try again in an hour." }, 429);

  const n = new Uint32Array(1); crypto.getRandomValues(n);
  const code = String(n[0] % 1000000).padStart(6, "0");
  await env.DB.prepare("INSERT OR REPLACE INTO login_codes (email, code_hash, expires_at, attempts, created_at) VALUES (?1,?2,?3,0,?4)")
    .bind(email, await sha256(`${code}:${email}`), t + 600, t).run();
  await env.DB.prepare("INSERT INTO login_log (email, ip, created_at) VALUES (?1,?2,?3)").bind(email, ip, t).run();

  if (!env.RESEND_API_KEY) return json({ error: "Email sending is not set up yet." }, 500);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.MAIL_FROM, to: [email], subject: `Your sign-in code: ${code}`,
        html: `<p>Your Solian Wolves blog sign-in code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p><p>It expires in 10 minutes. If you did not ask for it, you can ignore this email.</p>`,
      }),
    });
    if (!res.ok) { console.error("Resend", res.status, await res.text()); return json({ error: "We could not send the email. Please try again." }, 502); }
  } catch (e) { console.error(e); return json({ error: "We could not send the email. Please try again." }, 502); }
  return json({ ok: true });
}
