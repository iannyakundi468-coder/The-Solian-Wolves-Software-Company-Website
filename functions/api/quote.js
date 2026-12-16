const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const clean = (v, max) => String(v ?? "").trim().slice(0, max);

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }

  if (b.website) return json({ ok: true }); // honeypot: bots fill this, people never see it

  const q = {
    name: clean(b.name, 100), email: clean(b.email, 150), phone: clean(b.phone, 40),
    company: clean(b.company, 120), type: clean(b.type, 60), budget: clean(b.budget, 60),
    details: clean(b.details, 4000),
  };
  if (!q.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(q.email) || q.details.length < 10)
    return json({ error: "Please enter your name, a valid email and a few details about the project." }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "";
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM quotes WHERE ip = ?1 AND created_at > datetime('now','-1 hour')"
  ).bind(ip).first();
  if (recent.n >= 5) return json({ error: "Too many requests. Please try again later." }, 429);

  // Save first, so no request is lost even if email fails.
  await env.DB.prepare(
    "INSERT INTO quotes (name,email,phone,company,type,budget,details,ip) VALUES (?1,?2,?3,?4,?5,?6,?7,?8)"
  ).bind(q.name, q.email, q.phone, q.company, q.type, q.budget, q.details, ip).run();

  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({
          from: env.MAIL_FROM, to: [env.MAIL_TO], reply_to: q.email,
          subject: `Quote request from ${q.name}`,
          html: `<h2>New quote request</h2>
<p><b>Name:</b> ${esc(q.name)}<br><b>Email:</b> ${esc(q.email)}<br><b>Phone:</b> ${esc(q.phone)}<br>
<b>Company:</b> ${esc(q.company)}<br><b>Project type:</b> ${esc(q.type)}<br><b>Budget:</b> ${esc(q.budget)}</p>
<p style="white-space:pre-wrap">${esc(q.details)}</p>`,
        }),
      });
      if (!res.ok) console.error("Email failed", res.status, await res.text());
    } catch (err) { console.error("Email error", err); }
  }
  return json({ ok: true });
}
