export const DOMAIN = "https://solianwolves.com";
export const json = (o, status = 200, headers = {}) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const now = () => Math.floor(Date.now() / 1000);

export async function sha256(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
export function randomHex(bytes) {
  const a = new Uint8Array(bytes); crypto.getRandomValues(a);
  return [...a].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// Only mailboxes on the company domain may sign in.
export const EMAIL_RE = /^[a-z0-9][a-z0-9._-]{0,63}@solianwolves\.com$/;

export function getCookie(request, name) {
  const m = (request.headers.get("cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
  return m ? m[1] : null;
}
export async function getSession(request, env) {
  const t = getCookie(request, "sw_session");
  if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  const row = await env.DB.prepare("SELECT email, expires_at FROM sessions WHERE token_hash = ?1").bind(await sha256(t)).first();
  if (!row || row.expires_at < now()) return null;
  return { email: row.email };
}
// Returns { session } or { error: Response }. Changing requests must come from our own pages.
export async function requireAdmin(request, env, changing = false) {
  const session = await getSession(request, env);
  if (!session) return { error: json({ error: "Please sign in." }, 401) };
  if (changing) {
    if (request.headers.get("x-requested-with") !== "sw-admin") return { error: json({ error: "Bad request." }, 403) };
    const o = request.headers.get("origin");
    if (o) { let ok = false; try { ok = new URL(o).host === new URL(request.url).host; } catch {} if (!ok) return { error: json({ error: "Bad request origin." }, 403) }; }
  }
  return { session };
}

export function slugify(t) {
  return String(t).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "") || "post";
}
export function nameFromEmail(e) {
  const p = e.split("@")[0].split(/[._-]/)[0];
  return p.charAt(0).toUpperCase() + p.slice(1);
}
export function fmtDate(s) {
  const d = new Date(String(s).replace(" ", "T") + "Z");
  return isNaN(d) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Nairobi" });
}

// ---- HTML sanitiser: keeps a short list of safe tags and attributes, drops everything else ----
const ALLOWED = { p: [], h2: [], h3: [], h4: [], strong: [], b: [], em: [], i: [], u: [], ul: [], ol: [], li: [], blockquote: [], br: [], hr: [], code: [], pre: [], figure: [], figcaption: [], a: ["href"], img: ["src", "alt"] };
const VOID = new Set(["br", "hr", "img", "input", "link", "meta"]);
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "svg", "math", "noscript", "template", "textarea", "select", "option", "form", "button", "input", "link", "meta", "title", "head"]);
const attrEsc = (v) => v.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const safeUrl = (v, kind) => {
  v = v.trim();
  if (kind === "img") return /^(\/img\/[a-f0-9]{24}|https:\/\/[^\s"'<>]+)$/i.test(v) ? v : null;
  return /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(v) ? v : null;
};
export function sanitizeHtml(html) {
  html = String(html || "").slice(0, 400000);
  const out = [], stack = []; let skip = 0, skipTag = null;
  const re = /<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+|</g; let m;
  while ((m = re.exec(html))) {
    const tok = m[0];
    if (tok.startsWith("<!--")) continue;
    if (tok === "<") { if (!skip) out.push("&lt;"); continue; }
    if (tok[0] !== "<") { if (!skip) out.push(tok); continue; }
    const closing = tok[1] === "/";
    const name = tok.match(/^<\/?([a-zA-Z][a-zA-Z0-9]*)/)[1].toLowerCase();
    const selfClosed = tok.endsWith("/>");
    if (skip) { if (name === skipTag) { if (closing) skip--; else if (!VOID.has(name) && !selfClosed) skip++; } continue; }
    if (DROP_WITH_CONTENT.has(name)) { if (!closing && !VOID.has(name) && !selfClosed) { skip = 1; skipTag = name; } continue; }
    if (!(name in ALLOWED)) continue;
    if (closing) {
      if (VOID.has(name)) continue;
      const i = stack.lastIndexOf(name);
      if (i >= 0) while (stack.length > i) out.push(`</${stack.pop()}>`);
      continue;
    }
    let attrs = "", hasSrc = false;
    for (const a of tok.replace(/^<[a-zA-Z0-9]+/, "").matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
      const an = a[1].toLowerCase(); if (!ALLOWED[name].includes(an)) continue;
      const v = a[2] ?? a[3] ?? a[4] ?? "";
      if (an === "href" || an === "src") { const u = safeUrl(v, name === "img" ? "img" : "a"); if (!u) continue; attrs += ` ${an}="${attrEsc(u)}"`; if (an === "src") hasSrc = true; if (/^https?:/i.test(u)) attrs += ' rel="noopener"'; }
      else attrs += ` ${an}="${attrEsc(v)}"`;
    }
    if (name === "img" && !hasSrc) continue;
    out.push(`<${name}${attrs}>`);
    if (!VOID.has(name)) stack.push(name);
  }
  while (stack.length) out.push(`</${stack.pop()}>`);
  return out.join("");
}

// ---- Page shell shared by the dynamic blog pages (matches the static pages) ----
const NAV = [["/", "Home"], ["/about/", "About"], ["/services/", "Services"], ["/industries/", "Industries"], ["/team/", "Team"], ["/blog/", "Blog"], ["/contact/", "Contact"]];
export function shell({ title, desc, path, body, robots = "", ogImage = "/images/og.jpg", ogType = "website", ld = "" }) {
  const url = DOMAIN + path, img = ogImage.startsWith("http") ? ogImage : DOMAIN + ogImage;
  const nav = NAV.map(([h, l]) => `<a href="${h}"${h === "/blog/" ? " class=on" : ""}>${l}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ""}<link rel="canonical" href="${url}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="The Solian Wolves">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/images/logo-square.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&family=Montserrat:wght@500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
${ld ? `<script type="application/ld+json">${ld.replace(/</g, "\\u003c")}</script>\n` : ""}</head>
<body>
<header><div class="wrap">
<a class="brand" href="/"><img class="logo" src="/images/logo.png" alt="" width="36" height="36">The Solian Wolves</a>
<nav aria-label="Main">${nav}</nav>
</div></header>
<main>
${body}
</main>
<footer><div class="wrap">
<span>© <span id="yr"></span> The Solian Wolves Software Company Limited</span>
<span><a href="https://www.youtube.com/channel/UClyT5TV0p11sMI9sBcDLADA" rel="noopener">YouTube</a><a href="https://www.threads.com/@thesolianwolves" rel="noopener">Threads</a><a href="https://www.instagram.com/thesolianwolves/" rel="noopener">Instagram</a></span>
</div></footer>
<script>document.getElementById("yr").textContent=new Date().getFullYear();</script>
</body>
</html>
`;
}
export const html = (s, status = 200, extra = {}) => new Response(s, { status, headers: { "content-type": "text/html; charset=utf-8", ...extra } });
